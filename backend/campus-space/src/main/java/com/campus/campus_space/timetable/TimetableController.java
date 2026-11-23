package com.campus.campus_space.timetable;

import com.campus.campus_space.module.ModuleRepository;
import com.campus.campus_space.venue.VenueRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/timetable")
public class TimetableController {

    private final TimetableSlotRepository slotRepository;
    private final ModuleRepository moduleRepository;
    private final VenueRepository venueRepository;

    public TimetableController(TimetableSlotRepository slotRepository,
                               ModuleRepository moduleRepository,
                               VenueRepository venueRepository) {
        this.slotRepository = slotRepository;
        this.moduleRepository = moduleRepository;
        this.venueRepository = venueRepository;
    }

    // Get MY slots (current user)
    @GetMapping("/my")
    public ResponseEntity<List<TimetableSlot>> getMySlots(Authentication auth) {
        Long userId = (Long) auth.getCredentials();
        return ResponseEntity.ok(slotRepository.findByOwnerId(userId));
    }

    // Get ALL slots (for admin/oversight)
    @GetMapping
    public ResponseEntity<List<TimetableSlot>> getAll() {
        return ResponseEntity.ok(slotRepository.findAll());
    }

    @GetMapping("/module/{moduleId}")
    public ResponseEntity<List<TimetableSlot>> getByModule(@PathVariable Long moduleId) {
        return ResponseEntity.ok(slotRepository.findByModuleId(moduleId));
    }

    @GetMapping("/venue/{venueId}")
    public ResponseEntity<List<TimetableSlot>> getByVenue(@PathVariable Long venueId) {
        return ResponseEntity.ok(slotRepository.findByVenueId(venueId));
    }

    @GetMapping("/lecturer/{lecturerId}")
    public ResponseEntity<List<TimetableSlot>> getByLecturer(@PathVariable Long lecturerId) {
        return ResponseEntity.ok(slotRepository.findByLecturerId(lecturerId));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody TimetableSlot slot, Authentication auth) {
        // Get the current user's ID and role from the JWT
        Long userId = (Long) auth.getCredentials();
        String role = auth.getAuthorities().stream()
                .findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", ""))
                .orElse("STUDENT");

        // Validate required fields
        if (slot.getModuleId() == null || slot.getVenueId() == null
                || slot.getDayOfWeek() == null
                || slot.getStartTime() == null || slot.getEndTime() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Missing required fields"));
        }

        // Validate end > start
        if (!slot.getEndTime().isAfter(slot.getStartTime())) {
            return ResponseEntity.badRequest().body(Map.of("message", "End time must be after start time"));
        }

        // Validate day 1-5
        if (slot.getDayOfWeek() < 1 || slot.getDayOfWeek() > 5) {
            return ResponseEntity.badRequest().body(Map.of("message", "Day must be 1 (Monday) to 5 (Friday)"));
        }

        // Validate module exists
        if (!moduleRepository.existsById(slot.getModuleId())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Module not found"));
        }

        // Validate venue exists
        if (!venueRepository.existsById(slot.getVenueId())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Venue not found"));
        }

        // Clash check — STAFF ONLY
        if ("STAFF".equals(role)) {
            List<TimetableSlot> clashes = slotRepository.findOwnerClashes(
                    userId, slot.getDayOfWeek(), slot.getStartTime(), slot.getEndTime());

            if (!clashes.isEmpty()) {
                TimetableSlot c = clashes.get(0);
                return ResponseEntity.badRequest().body(Map.of(
                        "message", "You already have a class scheduled at that time",
                        "clashStart", c.getStartTime().toString(),
                        "clashEnd", c.getEndTime().toString()
                ));
            }
        }

        // Set the owner
        slot.setOwnerId(userId);

        TimetableSlot saved = slotRepository.save(slot);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody TimetableSlot updated, Authentication auth) {
        Long userId = (Long) auth.getCredentials();

        Optional<TimetableSlot> opt = slotRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        TimetableSlot existing = opt.get();

        // Only the owner can edit
        if (!existing.getOwnerId().equals(userId)) {
            return ResponseEntity.status(403).body(Map.of("message", "You can only edit your own slots"));
        }

        if (updated.getModuleId() != null) existing.setModuleId(updated.getModuleId());
        if (updated.getVenueId() != null) existing.setVenueId(updated.getVenueId());
        if (updated.getLecturerId() != null) existing.setLecturerId(updated.getLecturerId());
        if (updated.getDayOfWeek() != null) existing.setDayOfWeek(updated.getDayOfWeek());
        if (updated.getStartTime() != null) existing.setStartTime(updated.getStartTime());
        if (updated.getEndTime() != null) existing.setEndTime(updated.getEndTime());
        if (updated.getGroupName() != null) existing.setGroupName(updated.getGroupName());
        if (updated.getSemester() != null) existing.setSemester(updated.getSemester());

        if (!existing.getEndTime().isAfter(existing.getStartTime())) {
            return ResponseEntity.badRequest().body(Map.of("message", "End time must be after start time"));
        }

        TimetableSlot saved = slotRepository.save(existing);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, Authentication auth) {
        Long userId = (Long) auth.getCredentials();

        Optional<TimetableSlot> opt = slotRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        TimetableSlot slot = opt.get();

        // Only the owner can delete
        if (!slot.getOwnerId().equals(userId)) {
            return ResponseEntity.status(403).body(Map.of("message", "You can only delete your own slots"));
        }

        slotRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Slot deleted", "id", id));
    }
}