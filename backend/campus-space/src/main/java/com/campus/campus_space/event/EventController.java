package com.campus.campus_space.event;

import com.campus.campus_space.audit.AuditService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventRepository eventRepository;
    private final EventRsvpRepository rsvpRepository;
    private final AuditService auditService;

    public EventController(EventRepository eventRepository,
                           EventRsvpRepository rsvpRepository,
                           AuditService auditService) {
        this.eventRepository = eventRepository;
        this.rsvpRepository = rsvpRepository;
        this.auditService = auditService;
    }

    // Get all events with RSVP counts + current user's RSVP status
    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAll(Authentication auth) {
        Long currentUserId = (Long) auth.getCredentials();
        List<Event> events = eventRepository.findAllByOrderByDateAsc();

        List<Map<String, Object>> result = new ArrayList<>();
        for (Event e : events) {
            Map<String, Object> item = new HashMap<>();
            item.put("id", e.getId());
            item.put("title", e.getTitle());
            item.put("description", e.getDescription());
            item.put("category", e.getCategory());
            item.put("date", e.getDate());
            item.put("time", e.getTime());
            item.put("venue", e.getVenue());
            item.put("capacity", e.getCapacity());
            item.put("createdBy", e.getCreatedBy());
            item.put("createdByName", e.getCreatedByName());
            item.put("createdAt", e.getCreatedAt());
            item.put("going", rsvpRepository.countByEventIdAndStatus(e.getId(), "GOING"));
            item.put("interested", rsvpRepository.countByEventIdAndStatus(e.getId(), "INTERESTED"));

            Optional<EventRsvp> myRsvp = rsvpRepository.findByEventIdAndUserId(e.getId(), currentUserId);
            item.put("myRsvp", myRsvp.map(EventRsvp::getStatus).orElse(null));

            result.add(item);
        }
        return ResponseEntity.ok(result);
    }

    // Get single event
    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        Optional<Event> opt = eventRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(opt.get());
    }

    // Create event (STAFF or ADMIN only — enforced in SecurityConfig)
    @PostMapping
    public ResponseEntity<?> create(@RequestBody Event event, Authentication auth) {
        if (event.getTitle() == null || event.getTitle().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Title is required"));
        }
        if (event.getDate() == null || event.getTime() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Date and time are required"));
        }

        Long userId = (Long) auth.getCredentials();
        String email = auth.getName();

        event.setCreatedBy(userId);
        event.setCreatedByName(email);

        Event saved = eventRepository.save(event);
        return ResponseEntity.ok(saved);
    }

    // RSVP (students + anyone authenticated)
    @PostMapping("/{id}/rsvp")
    public ResponseEntity<?> rsvp(@PathVariable Long id,
                                  @RequestBody Map<String, String> body,
                                  Authentication auth) {
        String status = body.get("status");
        if (status != null && !status.equals("GOING") && !status.equals("INTERESTED")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid status"));
        }

        Long userId = (Long) auth.getCredentials();

        Optional<Event> eventOpt = eventRepository.findById(id);
        if (eventOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Event event = eventOpt.get();

        Optional<EventRsvp> existingOpt = rsvpRepository.findByEventIdAndUserId(id, userId);

        if (status == null) {
            existingOpt.ifPresent(rsvpRepository::delete);
            return ResponseEntity.ok(Map.of("message", "RSVP removed"));
        }

        if ("GOING".equals(status) && event.getCapacity() != null) {
            long goingCount = rsvpRepository.countByEventIdAndStatus(id, "GOING");
            boolean alreadyGoing = existingOpt.map(r -> "GOING".equals(r.getStatus())).orElse(false);
            if (!alreadyGoing && goingCount >= event.getCapacity()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "message", "Event is full",
                        "full", true
                ));
            }
        }

        if (existingOpt.isPresent()) {
            EventRsvp rsvp = existingOpt.get();
            rsvp.setStatus(status);
            rsvpRepository.save(rsvp);
        } else {
            EventRsvp rsvp = new EventRsvp();
            rsvp.setEventId(id);
            rsvp.setUserId(userId);
            rsvp.setStatus(status);
            rsvpRepository.save(rsvp);
        }

        return ResponseEntity.ok(Map.of("message", "RSVP updated", "status", status));
    }

    // Delete event (creator or ADMIN)
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, Authentication auth) {
        Optional<Event> opt = eventRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        Event event = opt.get();
        Long userId = (Long) auth.getCredentials();
        String role = auth.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "")).orElse("STUDENT");

        if (!event.getCreatedBy().equals(userId) && !"ADMIN".equals(role)) {
            auditService.logFailure(
                "EVENT_DELETE_DENIED", "EVENT", id,
                "Attempted to delete event \"" + event.getTitle() + "\"",
                "Not creator or admin"
            );
            return ResponseEntity.status(403).body(Map.of("message", "Only the creator or an admin can delete"));
        }

        String title = event.getTitle();
        List<EventRsvp> rsvps = rsvpRepository.findByEventId(id);
        rsvpRepository.deleteAll(rsvps);
        eventRepository.deleteById(id);

        auditService.log(
            "EVENT_DELETED", "EVENT", id,
            "Deleted event \"" + title + "\""
        );

        return ResponseEntity.ok(Map.of("message", "Event deleted"));
    }
}