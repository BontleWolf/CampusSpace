package com.campus.campus_space.directory;

import com.campus.campus_space.audit.AuditService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/places")
public class PlaceController {

    private final PlaceRepository placeRepository;
    private final AuditService auditService;

    public PlaceController(PlaceRepository placeRepository, AuditService auditService) {
        this.placeRepository = placeRepository;
        this.auditService = auditService;
    }

    // List all places (any authenticated user)
    @GetMapping
    public ResponseEntity<List<Place>> getAll() {
        return ResponseEntity.ok(placeRepository.findAllByOrderByNameAsc());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        Optional<Place> opt = placeRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(opt.get());
    }

    // Create (STAFF/ADMIN only — enforced in SecurityConfig)
    @PostMapping
    public ResponseEntity<?> create(@RequestBody Place place, Authentication auth) {
        if (place.getName() == null || place.getName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Name is required"));
        }
        if (place.getCategory() == null || place.getCategory().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Category is required"));
        }
        if (place.getLocation() == null || place.getLocation().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Location is required"));
        }

        place.setCreatedBy((Long) auth.getCredentials());
        Place saved = placeRepository.save(place);

        auditService.log(
            "PLACE_CREATED", "PLACE", saved.getId(),
            "Added place \"" + saved.getName() + "\""
        );

        return ResponseEntity.ok(saved);
    }

    // Update (STAFF/ADMIN only)
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Place updated, Authentication auth) {
        Optional<Place> opt = placeRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        Place place = opt.get();
        if (updated.getName() != null) place.setName(updated.getName());
        if (updated.getCategory() != null) place.setCategory(updated.getCategory());
        if (updated.getDescription() != null) place.setDescription(updated.getDescription());
        if (updated.getLocation() != null) place.setLocation(updated.getLocation());
        if (updated.getHours() != null) place.setHours(updated.getHours());
        if (updated.getContact() != null) place.setContact(updated.getContact());
        if (updated.getCapacity() != null) place.setCapacity(updated.getCapacity());

        Place saved = placeRepository.save(place);

        auditService.log(
            "PLACE_UPDATED", "PLACE", saved.getId(),
            "Updated place \"" + saved.getName() + "\""
        );

        return ResponseEntity.ok(saved);
    }

    // Delete (STAFF/ADMIN only)
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        Optional<Place> opt = placeRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        String name = opt.get().getName();
        placeRepository.deleteById(id);

        auditService.log(
            "PLACE_DELETED", "PLACE", id,
            "Deleted place \"" + name + "\""
        );

        return ResponseEntity.ok(Map.of("message", "Place deleted"));
    }
}