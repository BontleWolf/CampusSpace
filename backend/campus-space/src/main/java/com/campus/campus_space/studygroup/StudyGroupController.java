package com.campus.campus_space.studygroup;

import com.campus.campus_space.audit.AuditService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/study-groups")
public class StudyGroupController {

    private final StudyGroupRepository groupRepository;
    private final GroupMemberRepository memberRepository;
    private final AuditService auditService;

    public StudyGroupController(StudyGroupRepository groupRepository,
                                GroupMemberRepository memberRepository,
                                AuditService auditService) {
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.auditService = auditService;
    }

    // List all groups with member counts + my membership
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAll(Authentication auth) {
        Long currentUserId = (Long) auth.getCredentials();
        List<StudyGroup> groups = groupRepository.findAllByOrderByCreatedAtDesc();

        List<Map<String, Object>> result = new ArrayList<>();
        for (StudyGroup g : groups) {
            result.add(enrichGroup(g, currentUserId));
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id, Authentication auth) {
        Optional<StudyGroup> opt = groupRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();
        Long uid = (Long) auth.getCredentials();
        return ResponseEntity.ok(enrichGroup(opt.get(), uid));
    }

    // Create group — auto-adds creator as OWNER
    @PostMapping
    @Transactional
    public ResponseEntity<?> create(@RequestBody StudyGroup group, Authentication auth) {
        if (group.getName() == null || group.getName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Group name is required"));
        }

        Long userId = (Long) auth.getCredentials();
        group.setCreatorId(userId);
        group.setCreatorName(auth.getName());

        StudyGroup saved = groupRepository.save(group);

        GroupMember owner = new GroupMember();
        owner.setGroupId(saved.getId());
        owner.setUserId(userId);
        owner.setUserName(auth.getName());
        owner.setRole("OWNER");
        memberRepository.save(owner);

        return ResponseEntity.ok(enrichGroup(saved, userId));
    }

    // Join group — creates a PENDING record if approval required
    @PostMapping("/{id}/join")
    @Transactional
    public ResponseEntity<?> join(@PathVariable Long id, Authentication auth) {
        Optional<StudyGroup> opt = groupRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        StudyGroup group = opt.get();
        Long userId = (Long) auth.getCredentials();

        if (memberRepository.findByGroupIdAndUserId(id, userId).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Already a member or request pending"));
        }

        long count = memberRepository.countByGroupId(id);
        if (group.getMaxMembers() != null && count >= group.getMaxMembers()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Group is full"));
        }

        GroupMember member = new GroupMember();
        member.setGroupId(id);
        member.setUserId(userId);
        member.setUserName(auth.getName());

        if (Boolean.TRUE.equals(group.getRequireApproval())) {
            member.setRole("PENDING");
            memberRepository.save(member);
            return ResponseEntity.ok(Map.of(
                    "message", "Request sent. Waiting for owner approval.",
                    "pending", true
            ));
        }

        member.setRole("MEMBER");
        memberRepository.save(member);
        return ResponseEntity.ok(Map.of("message", "Joined group"));
    }

    // Leave group
    @PostMapping("/{id}/leave")
    @Transactional
    public ResponseEntity<?> leave(@PathVariable Long id, Authentication auth) {
        Long userId = (Long) auth.getCredentials();
        Optional<GroupMember> member = memberRepository.findByGroupIdAndUserId(id, userId);

        if (member.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Not a member"));
        }

        if ("OWNER".equals(member.get().getRole())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Owner cannot leave. Delete the group instead."));
        }

        memberRepository.delete(member.get());
        return ResponseEntity.ok(Map.of("message", "Left group"));
    }

    // Delete group (creator or admin)
    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long id, Authentication auth) {
        Optional<StudyGroup> opt = groupRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        StudyGroup group = opt.get();
        Long userId = (Long) auth.getCredentials();
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().replace("ROLE_", "").equals("ADMIN"));

        if (!group.getCreatorId().equals(userId) && !isAdmin) {
            auditService.logFailure(
                "GROUP_DELETE_DENIED", "STUDY_GROUP", id,
                "Attempted to delete group \"" + group.getName() + "\"",
                "Not creator or admin"
            );
            return ResponseEntity.status(403).body(Map.of("message", "Only the creator or admin can delete"));
        }

        String name = group.getName();
        memberRepository.deleteByGroupId(id);
        groupRepository.deleteById(id);

        auditService.log(
            "GROUP_DELETED", "STUDY_GROUP", id,
            "Deleted study group \"" + name + "\""
        );

        return ResponseEntity.ok(Map.of("message", "Group deleted"));
    }

    // Members list
    @GetMapping("/{id}/members")
    public ResponseEntity<?> members(@PathVariable Long id) {
        if (!groupRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(memberRepository.findByGroupId(id));
    }

    // ============================================================
    //  Pending requests endpoints
    // ============================================================

    @GetMapping("/{id}/pending")
    public ResponseEntity<?> getPending(@PathVariable Long id, Authentication auth) {
        Optional<StudyGroup> opt = groupRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        StudyGroup group = opt.get();
        Long userId = (Long) auth.getCredentials();

        if (!group.getCreatorId().equals(userId)) {
            boolean isAdmin = auth.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().replace("ROLE_", "").equals("ADMIN"));
            if (!isAdmin) {
                return ResponseEntity.status(403).body(Map.of("message", "Only the owner can view requests"));
            }
        }

        List<GroupMember> pending = memberRepository.findByGroupId(id).stream()
                .filter(m -> "PENDING".equals(m.getRole()))
                .toList();

        return ResponseEntity.ok(pending);
    }

    @PostMapping("/{id}/approve/{memberId}")
    @Transactional
    public ResponseEntity<?> approveRequest(@PathVariable Long id,
                                            @PathVariable Long memberId,
                                            Authentication auth) {
        return decideRequest(id, memberId, "MEMBER", auth);
    }

    @PostMapping("/{id}/reject/{memberId}")
    @Transactional
    public ResponseEntity<?> rejectRequest(@PathVariable Long id,
                                           @PathVariable Long memberId,
                                           Authentication auth) {
        return decideRequest(id, memberId, "REJECTED", auth);
    }

    private ResponseEntity<?> decideRequest(Long groupId, Long memberId, String newRole, Authentication auth) {
        Optional<StudyGroup> groupOpt = groupRepository.findById(groupId);
        if (groupOpt.isEmpty()) return ResponseEntity.notFound().build();

        StudyGroup group = groupOpt.get();
        Long userId = (Long) auth.getCredentials();

        if (!group.getCreatorId().equals(userId)) {
            boolean isAdmin = auth.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().replace("ROLE_", "").equals("ADMIN"));
            if (!isAdmin) {
                return ResponseEntity.status(403).body(Map.of("message", "Only the owner can decide requests"));
            }
        }

        Optional<GroupMember> memberOpt = memberRepository.findById(memberId);
        if (memberOpt.isEmpty()) return ResponseEntity.notFound().build();

        GroupMember member = memberOpt.get();

        if (!member.getGroupId().equals(groupId)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Member does not belong to this group"));
        }

        if (!"PENDING".equals(member.getRole())) {
            return ResponseEntity.badRequest().body(Map.of("message", "This member is not pending"));
        }

        if ("MEMBER".equals(newRole)) {
            long count = memberRepository.countByGroupId(groupId);
            if (group.getMaxMembers() != null && count >= group.getMaxMembers()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Group is full"));
            }
            member.setRole(newRole);
            memberRepository.save(member);
            return ResponseEntity.ok(Map.of("message", "Request approved"));
        }

        if ("REJECTED".equals(newRole)) {
            memberRepository.delete(member);
            return ResponseEntity.ok(Map.of("message", "Request rejected"));
        }

        return ResponseEntity.badRequest().body(Map.of("message", "Invalid action"));
    }

    // ============================================================
    //  Enrich with member count + my role + pending count
    // ============================================================
    private Map<String, Object> enrichGroup(StudyGroup g, Long currentUserId) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", g.getId());
        m.put("name", g.getName());
        m.put("description", g.getDescription());
        m.put("moduleCode", g.getModuleCode());
        m.put("day", g.getDay());
        m.put("time", g.getTime());
        m.put("venue", g.getVenue());
        m.put("creatorId", g.getCreatorId());
        m.put("creatorName", g.getCreatorName());
        m.put("maxMembers", g.getMaxMembers());
        m.put("requireApproval", g.getRequireApproval());
        m.put("createdAt", g.getCreatedAt());

        List<GroupMember> members = memberRepository.findByGroupId(g.getId());

        long memberCount = members.stream()
                .filter(mm -> !"PENDING".equals(mm.getRole()) && !"REJECTED".equals(mm.getRole()))
                .count();
        long pendingCount = members.stream()
                .filter(mm -> "PENDING".equals(mm.getRole()))
                .count();

        m.put("memberCount", memberCount);
        m.put("pendingCount", pendingCount);

        Optional<GroupMember> mine = memberRepository.findByGroupIdAndUserId(g.getId(), currentUserId);
        m.put("myRole", mine.map(GroupMember::getRole).orElse(null));

        return m;
    }
}