package com.campus.campus_space.venue;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/venues")
public class VenueController {

    private final VenueRepository venueRepository;

    public VenueController(VenueRepository venueRepository) {
        this.venueRepository = venueRepository;
    }

    @GetMapping
    public ResponseEntity<List<Venue>> getAll() {
        return ResponseEntity.ok(venueRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        Optional<Venue> opt = venueRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(opt.get());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Venue venue) {
        if (venue.getName() == null || venue.getName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Venue name is required"));
        }

        Venue saved = venueRepository.save(venue);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Venue updated) {
        Optional<Venue> opt = venueRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Venue existing = opt.get();

        if (updated.getName() != null) existing.setName(updated.getName());
        if (updated.getBuilding() != null) existing.setBuilding(updated.getBuilding());
        if (updated.getType() != null) existing.setType(updated.getType());
        if (updated.getCapacity() != null) existing.setCapacity(updated.getCapacity());
        if (updated.getCampus() != null) existing.setCampus(updated.getCampus());

        Venue saved = venueRepository.save(existing);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!venueRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        venueRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Venue deleted", "id", id));
    }
}