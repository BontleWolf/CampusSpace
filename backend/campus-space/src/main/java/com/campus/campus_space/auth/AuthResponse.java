package com.campus.campus_space.auth;

import com.campus.campus_space.user.Role;

public class AuthResponse {

    private String token;
    private String message;
    private Long userId;
    private String email;
    private String firstName;
    private String lastName;
    private Role role;

    public AuthResponse() {}

    public AuthResponse(String token, String message, Long userId, String email,
                        String firstName, String lastName, Role role) {
        this.token = token;
        this.message = message;
        this.userId = userId;
        this.email = email;
        this.firstName = firstName;
        this.lastName = lastName;
        this.role = role;
    }

    public static AuthResponse messageOnly(String message) {
        AuthResponse r = new AuthResponse();
        r.message = message;
        return r;
    }

    // --- Getters and setters ---

    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }

    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
}