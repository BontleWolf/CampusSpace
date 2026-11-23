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

        // Suspend a user
    @PostMapping("/suspend/{id}")
    public ResponseEntity<?> suspendUser(@PathVariable Long id,
                                          @RequestBody(required = false) Map<String, String> body) {
        Optional<User> opt = userRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "User not found"));
        }

        User user = opt.get();

        if (user.getRole() == com.campus.campus_space.user.Role.ADMIN) {
            return ResponseEntity.badRequest().body(Map.of("message", "Cannot suspend another admin"));
        }

        user.setStatus(Status.SUSPENDED);
        userRepository.save(user);

        String reason = body != null ? body.getOrDefault("reason", "Suspended by admin") : "Suspended by admin";

        return ResponseEntity.ok(Map.of(
                "message", "User suspended",
                "reason", reason,
                "userId", user.getId()
        ));
    }

    // Unsuspend (reactivate) a user
    @PostMapping("/unsuspend/{id}")
    public ResponseEntity<?> unsuspendUser(@PathVariable Long id) {
        Optional<User> opt = userRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "User not found"));
        }

        User user = opt.get();
        user.setStatus(Status.APPROVED);
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "User reactivated",
                "userId", user.getId()
        ));
    }

    // Change role
    @PostMapping("/change-role/{id}")
    public ResponseEntity<?> changeRole(@PathVariable Long id,
                                         @RequestBody Map<String, String> body) {
        Optional<User> opt = userRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "User not found"));
        }

        String newRoleStr = body.get("role");
        if (newRoleStr == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Role is required"));
        }

        com.campus.campus_space.user.Role newRole;
        try {
            newRole = com.campus.campus_space.user.Role.valueOf(newRoleStr.toUpperCase());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid role"));
        }

        User user = opt.get();
        user.setRole(newRole);
        userRepository.save(user);

        return ResponseEntity.ok(Map.of(
                "message", "Role updated",
                "userId", user.getId(),
                "newRole", newRole.name()
        ));
    }

    // Delete user
    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        Optional<User> opt = userRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "User not found"));
        }

        User user = opt.get();

        if (user.getRole() == com.campus.campus_space.user.Role.ADMIN) {
            return ResponseEntity.badRequest().body(Map.of("message", "Cannot delete an admin account"));
        }

        userRepository.deleteById(id);

        return ResponseEntity.ok(Map.of(
                "message", "User deleted",
                "userId", id
        ));
    }
}