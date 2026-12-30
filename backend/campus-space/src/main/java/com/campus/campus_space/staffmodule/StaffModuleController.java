package com.campus.campus_space.staffmodule;

import com.campus.campus_space.audit.AuditService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/staff/modules")
public class StaffModuleController {

    private final StaffModuleRepository repository;
    private final AuditService auditService;

    public StaffModuleController(StaffModuleRepository repository,
                                 AuditService auditService) {
        this.repository = repository;
        this.auditService = auditService;
    }

    // GET /api/staff/modules?status=active|archived  (omit for all)
    @GetMapping
    public ResponseEntity<List<StaffModule>> list(
            @RequestParam(required = false) String status,
            Authentication auth) {

        Long staffId = (Long) auth.getCredentials();

        List<StaffModule> modules = (status == null || status.isBlank())
                ? repository.findByStaffIdOrderByCodeAsc(staffId)
                : repository.findByStaffIdAndStatusOrderByCodeAsc(staffId, status.toLowerCase());

        return ResponseEntity.ok(modules);
    }

    // GET /api/staff/modules/{id}
    @GetMapping("/{id}")
    public ResponseEntity<?> getOne(@PathVariable Long id, Authentication auth) {
        Long staffId = (Long) auth.getCredentials();

        Optional<StaffModule> opt = repository.findByIdAndStaffId(id, staffId);
        if (opt.isEmpty()) {
            return ResponseEntity.status(404)
                    .body(Map.of("message", "Module not found"));
        }
        return ResponseEntity.ok(opt.get());
    }

    // PUT /api/staff/modules/{id}  — edit name, credits, semester, description
    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> update(@PathVariable Long id,
                                    @RequestBody StaffModule incoming,
                                    Authentication auth) {

        Long staffId = (Long) auth.getCredentials();

        Optional<StaffModule> opt = repository.findByIdAndStaffId(id, staffId);
        if (opt.isEmpty()) {
            return ResponseEntity.status(404)
                    .body(Map.of("message", "Module not found"));
        }

        StaffModule mod = opt.get();

        if (incoming.getName() == null || incoming.getName().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Module name is required"));
        }
        if (incoming.getCredits() == null || incoming.getCredits() < 1) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Credits must be at least 1"));
        }
        if (incoming.getSemester() == null || incoming.getSemester().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Semester is required"));
        }

        String oldName = mod.getName();

        mod.setName(incoming.getName().trim());
        mod.setCredits(incoming.getCredits());
        mod.setSemester(incoming.getSemester().trim());
        mod.setDescription(incoming.getDescription());

        repository.save(mod);

        auditService.log(
                "MODULE_UPDATED",
                "STAFF_MODULE",
                mod.getId(),
                "Updated module " + mod.getCode()
                        + (oldName.equals(mod.getName()) ? "" : " (renamed from \"" + oldName + "\")")
        );

        return ResponseEntity.ok(mod);
    }

        // POST /api/staff/modules — create a new module for the logged-in staff member
    @PostMapping
    @Transactional
    public ResponseEntity<?> create(@RequestBody StaffModule incoming, Authentication auth) {

        Long staffId = (Long) auth.getCredentials();

        if (incoming.getCode() == null || incoming.getCode().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Module code is required"));
        }
        if (incoming.getName() == null || incoming.getName().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Module name is required"));
        }
        if (incoming.getCredits() == null || incoming.getCredits() < 1) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Credits must be at least 1"));
        }
        if (incoming.getSemester() == null || incoming.getSemester().isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "Semester is required"));
        }

        String code = incoming.getCode().trim().toUpperCase();

        if (repository.existsByStaffIdAndCode(staffId, code)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", "You already have a module with code " + code));
        }

        StaffModule mod = new StaffModule();
        mod.setStaffId(staffId);
        mod.setCode(code);
        mod.setName(incoming.getName().trim());
        mod.setCredits(incoming.getCredits());
        mod.setSemester(incoming.getSemester().trim());
        mod.setDescription(incoming.getDescription());
        mod.setStatus("active");

        StaffModule saved = repository.save(mod);

        auditService.log(
                "MODULE_CREATED",
                "STAFF_MODULE",
                saved.getId(),
                "Created module " + saved.getCode() + " — " + saved.getName()
        );

        return ResponseEntity.ok(saved);
    }
}
