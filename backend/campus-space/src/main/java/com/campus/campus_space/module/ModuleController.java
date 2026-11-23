package com.campus.campus_space.module;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/modules")
public class ModuleController {

    private final ModuleRepository moduleRepository;

    public ModuleController(ModuleRepository moduleRepository) {
        this.moduleRepository = moduleRepository;
    }

    @GetMapping
    public ResponseEntity<List<Module>> getAll() {
        return ResponseEntity.ok(moduleRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        Optional<Module> opt = moduleRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(opt.get());
    }

    @GetMapping("/code/{code}")
    public ResponseEntity<?> getByCode(@PathVariable String code) {
        Optional<Module> opt = moduleRepository.findByCode(code.toUpperCase());
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(opt.get());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Module module) {
        if (module.getCode() == null || module.getCode().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Module code is required"));
        }
        module.setCode(module.getCode().toUpperCase());

        if (moduleRepository.existsByCode(module.getCode())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Module code already exists"));
        }

        Module saved = moduleRepository.save(module);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Module updated) {
        Optional<Module> opt = moduleRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Module existing = opt.get();

        if (updated.getCode() != null && !updated.getCode().isBlank()) {
            String newCode = updated.getCode().toUpperCase();
            if (!newCode.equals(existing.getCode()) && moduleRepository.existsByCode(newCode)) {
                return ResponseEntity.badRequest().body(Map.of("message", "Module code already in use"));
            }
            existing.setCode(newCode);
        }

        if (updated.getName() != null) existing.setName(updated.getName());
        if (updated.getCredits() != null) existing.setCredits(updated.getCredits());
        if (updated.getFaculty() != null) existing.setFaculty(updated.getFaculty());
        if (updated.getSemester() != null) existing.setSemester(updated.getSemester());
        if (updated.getLecturerId() != null) existing.setLecturerId(updated.getLecturerId());

        Module saved = moduleRepository.save(existing);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!moduleRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        moduleRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Module deleted", "id", id));
    }
}