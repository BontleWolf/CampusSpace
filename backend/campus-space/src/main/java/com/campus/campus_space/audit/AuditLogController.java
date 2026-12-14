package com.campus.campus_space.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/audit-logs")
@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
public class AuditLogController {

    private final AuditLogRepository repository;

    public AuditLogController(AuditLogRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> list(
            @RequestParam(required = false) String category,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "200") int size
    ) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 200));

        Page<AuditLog> pageResult = repository.findAllPaged(pageable);
        List<AuditLog> filtered = pageResult.getContent();

        if (from != null) {
            filtered = filtered.stream()
                    .filter(a -> a.getCreatedAt() != null && !a.getCreatedAt().isBefore(from))
                    .collect(Collectors.toList());
        }
        if (to != null) {
            filtered = filtered.stream()
                    .filter(a -> a.getCreatedAt() != null && !a.getCreatedAt().isAfter(to))
                    .collect(Collectors.toList());
        }
        if (category != null && !category.isBlank() && !"all".equalsIgnoreCase(category)) {
            String cat = category.toLowerCase();
            filtered = filtered.stream()
                    .filter(a -> matchesCategory(a.getAction(), cat))
                    .collect(Collectors.toList());
        }

        Map<String, Object> stats = new HashMap<>();
        stats.put("total",      repository.count());
        stats.put("approvals",  repository.countByActionContaining("APPROV"));
        stats.put("rejections", repository.countByActionContaining("REJECT"));
        stats.put("deletions",  repository.countByActionContaining("DELET"));

        Map<String, Object> body = new HashMap<>();
        body.put("content",       filtered);
        body.put("totalElements", filtered.size());
        body.put("totalPages",    pageResult.getTotalPages());
        body.put("page",          pageResult.getNumber());
        body.put("size",          pageResult.getSize());
        body.put("stats",         stats);
        return ResponseEntity.ok(body);
    }

    private boolean matchesCategory(String action, String category) {
        if (action == null) return false;
        String a = action.toUpperCase();
        return switch (category) {
            case "approve" -> a.contains("APPROV");
            case "reject"  -> a.contains("REJECT");
            case "delete"  -> a.contains("DELET");
            case "create"  -> a.contains("CREAT");
            case "edit"    -> a.contains("UPDAT") || a.contains("EDIT");
            default        -> true;
        };
    }

    @GetMapping("/recent")
    public ResponseEntity<List<AuditLog>> recent(@RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(
                repository.findRecent(PageRequest.of(0, Math.min(limit, 100)))
        );
    }
}