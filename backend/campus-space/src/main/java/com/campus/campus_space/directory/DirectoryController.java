package com.campus.campus_space.directory;

import com.campus.campus_space.user.Status;
import com.campus.campus_space.user.User;
import com.campus.campus_space.user.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/directory")
public class DirectoryController {

    private final UserRepository userRepository;

    public DirectoryController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/people")
    public ResponseEntity<List<Map<String, Object>>> getPeople() {
        List<User> users = userRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();

        for (User u : users) {
            if (u.getStatus() != Status.APPROVED) continue;

            // Hide admins from the public directory
            String userRole = u.getRole() != null ? u.getRole().name() : "STUDENT";
            if ("ADMIN".equals(userRole) || "SUPER_ADMIN".equals(userRole)) continue;

            Map<String, Object> m = new HashMap<>();
            m.put("id", u.getId());
            String first = u.getFirstName() != null ? u.getFirstName() : "";
            String last  = u.getLastName()  != null ? u.getLastName()  : "";
            m.put("name", (first + " " + last).trim());
            m.put("email", u.getEmail());

            String normalizedRole = switch (userRole) {
                case "LECTURER" -> "lecturer";
                case "STAFF", "FACULTY_ADMIN" -> "staff";
                default -> "student";
            };
            m.put("role", normalizedRole);
            m.put("roleLabel", switch (normalizedRole) {
                case "lecturer" -> "Lecturer";
                case "staff" -> "Staff";
                default -> "Student";
            });

            m.put("phone", u.getPhoneNumber() != null ? u.getPhoneNumber() : "");
            m.put("office", "");
            m.put("officeHours", "");
            m.put("department", "");
            m.put("faculty", "");

            result.add(m);
        }
        return ResponseEntity.ok(result);
    }
}