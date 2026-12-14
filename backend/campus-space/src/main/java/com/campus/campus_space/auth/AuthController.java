package com.campus.campus_space.auth;

import com.campus.campus_space.user.User;
import com.campus.campus_space.user.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;

    public AuthController(AuthService authService, UserRepository userRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
    }

    @PostMapping("/signup")
    public ResponseEntity<AuthResponse> signup(@RequestBody SignupRequest request) {
        AuthResponse response = authService.signup(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/ping")
    public ResponseEntity<String> ping() {
        return ResponseEntity.ok("Auth endpoints are live");
    }

    // ---------- Current user ----------
    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication auth) {
        Long userId = (Long) auth.getCredentials();
        Optional<User> opt = userRepository.findById(userId);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        User u = opt.get();
        Map<String, Object> m = new HashMap<>();
        m.put("id", u.getId());
        m.put("email", u.getEmail());
        m.put("firstName", safe(u.getFirstName()));
        m.put("lastName", safe(u.getLastName()));
        m.put("phoneNumber", safe(u.getPhoneNumber()));
        m.put("studentNumber", safe(u.getStudentNumber()));
        m.put("staffNumber", safe(u.getStaffNumber()));
        m.put("course", safe(u.getCourse()));
        m.put("yearOfStudy", safe(u.getYearOfStudy()));
        m.put("faculty", safe(u.getFaculty()));
        m.put("campus", safe(u.getCampus()));

        // staff fields
        m.put("department", safe(u.getDepartment()));
        m.put("officeLocation", safe(u.getOfficeLocation()));
        m.put("officeHoursMonday", safe(u.getOfficeHoursMonday()));
        m.put("officeHoursTuesday", safe(u.getOfficeHoursTuesday()));
        m.put("officeHoursWednesday", safe(u.getOfficeHoursWednesday()));
        m.put("officeHoursThursday", safe(u.getOfficeHoursThursday()));
        m.put("officeHoursFriday", safe(u.getOfficeHoursFriday()));
        m.put("officeHoursNotes", safe(u.getOfficeHoursNotes()));

        m.put("role", u.getRole() != null ? u.getRole().name() : "STUDENT");
        m.put("status", u.getStatus() != null ? u.getStatus().name() : "PENDING");
        m.put("createdAt", u.getCreatedAt());

        return ResponseEntity.ok(m);
    }

    // ---------- Update current user ----------
    @PutMapping("/me")
    public ResponseEntity<?> updateMe(@RequestBody Map<String, String> body, Authentication auth) {
        Long userId = (Long) auth.getCredentials();
        Optional<User> opt = userRepository.findById(userId);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        User u = opt.get();

        if (body.containsKey("firstName"))   u.setFirstName(body.get("firstName"));
        if (body.containsKey("lastName"))    u.setLastName(body.get("lastName"));
        if (body.containsKey("phoneNumber")) u.setPhoneNumber(body.get("phoneNumber"));
        if (body.containsKey("course"))      u.setCourse(body.get("course"));
        if (body.containsKey("yearOfStudy")) u.setYearOfStudy(body.get("yearOfStudy"));
        if (body.containsKey("campus"))      u.setCampus(body.get("campus"));

        // staff fields
        if (body.containsKey("department"))           u.setDepartment(body.get("department"));
        if (body.containsKey("officeLocation"))       u.setOfficeLocation(body.get("officeLocation"));
        if (body.containsKey("officeHoursMonday"))    u.setOfficeHoursMonday(body.get("officeHoursMonday"));
        if (body.containsKey("officeHoursTuesday"))   u.setOfficeHoursTuesday(body.get("officeHoursTuesday"));
        if (body.containsKey("officeHoursWednesday")) u.setOfficeHoursWednesday(body.get("officeHoursWednesday"));
        if (body.containsKey("officeHoursThursday"))  u.setOfficeHoursThursday(body.get("officeHoursThursday"));
        if (body.containsKey("officeHoursFriday"))    u.setOfficeHoursFriday(body.get("officeHoursFriday"));
        if (body.containsKey("officeHoursNotes"))     u.setOfficeHoursNotes(body.get("officeHoursNotes"));

        userRepository.save(u);
        return ResponseEntity.ok(Map.of("message", "Profile updated"));
    }

    private String safe(String s) { return s != null ? s : ""; }
}