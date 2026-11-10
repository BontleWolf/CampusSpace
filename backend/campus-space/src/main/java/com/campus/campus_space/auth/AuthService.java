package com.campus.campus_space.auth;

import com.campus.campus_space.user.Role;
import com.campus.campus_space.user.Status;
import com.campus.campus_space.user.User;
import com.campus.campus_space.user.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    public AuthResponse signup(SignupRequest request) {
        // Only STUDENT and STAFF can self-register
        if (request.getRole() != Role.STUDENT && request.getRole() != Role.STAFF) {
            return AuthResponse.messageOnly("Invalid role for registration");
        }

        String email = request.getEmail() == null ? "" : request.getEmail().trim().toLowerCase();

        // Email domain enforcement
        if (request.getRole() == Role.STUDENT && !email.endsWith("@tut4life.ac.za")) {
            return AuthResponse.messageOnly("Student email must end with @tut4life.ac.za");
        }
        if (request.getRole() == Role.STAFF && !email.endsWith("@tut.ac.za")) {
            return AuthResponse.messageOnly("Staff email must end with @tut.ac.za");
        }

        if (userRepository.existsByEmail(email)) {
            return AuthResponse.messageOnly("Email already registered");
        }

        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setPhoneNumber(request.getPhoneNumber());
        user.setRole(request.getRole());
        user.setStatus(Status.PENDING);

        if (request.getRole() == Role.STUDENT) {
            user.setStudentNumber(request.getStudentNumber());
        } else {
            user.setStaffNumber(request.getStaffNumber());
        }

        userRepository.save(user);

        return AuthResponse.messageOnly(
                "Account created. Wait for admin approval before logging in.");
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.getEmail() == null ? "" : request.getEmail().trim().toLowerCase();

        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isEmpty()) {
            return AuthResponse.messageOnly("Invalid email or password");
        }

        User user = userOpt.get();

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            return AuthResponse.messageOnly("Invalid email or password");
        }

        if (user.getStatus() != Status.APPROVED) {
            return AuthResponse.messageOnly(
                    "Your account is " + user.getStatus().name().toLowerCase() +
                    ". Please wait for admin approval.");
        }

        String token = jwtUtil.generateToken(
                user.getEmail(), user.getId(), user.getRole().name());

        return new AuthResponse(
                token,
                "Login successful",
                user.getId(),
                user.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                user.getRole()
        );
    }
}