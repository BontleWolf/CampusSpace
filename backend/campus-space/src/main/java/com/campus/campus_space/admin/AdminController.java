package com.campus.campus_space.admin;

import com.campus.campus_space.user.Status;
import com.campus.campus_space.user.User;
import com.campus.campus_space.user.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final UserRepository userRepository;

    public AdminController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    // List all pending users
    @GetMapping("/pending")
    public ResponseEntity<List<User>> getPendingUsers() {
        List<User> pending = userRepository.findAll()
                .stream()
                .filter(u -> u.getStatus() == Status.PENDING)
                .toList();
        return ResponseEntity.ok(pending);
    }

    // List all users (for the Users page later)
    @GetMapping("/users")
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(userRepository.findAll());
    }

    // Approve a user
    @PostMapping("/approve/{id}")
    public ResponseEntity<?> approveUser(@PathVariable Long id) {
        Optional<User> opt = userRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "User not found"));
        }

        User user = opt.get();
        user.setStatus(Status.APPROVED);
        user.setApprovedAt(LocalDateTime.now());
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "User approved",
                "userId", user.getId(),
                "email", user.getEmail()
        ));
    }

    // Reject a user
    @PostMapping("/reject/{id}")
    public ResponseEntity<?> rejectUser(@PathVariable Long id,
                                        @RequestBody(required = false) Map<String, String> body) {
        Optional<User> opt = userRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "User not found"));
        }

        User user = opt.get();
        user.setStatus(Status.REJECTED);
        userRepository.save(user);

        String reason = body != null ? body.getOrDefault("reason", "No reason provided") : "No reason provided";

        return ResponseEntity.ok(Map.of(
                "message", "User rejected",
                "reason", reason,
                "userId", user.getId()
        ));
    }
}