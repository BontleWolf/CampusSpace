package com.campus.campus_space.user;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @com.fasterxml.jackson.annotation.JsonIgnore
    @Column(nullable = false)
    private String passwordHash;

    @Column(nullable = false)
    private String firstName;

    @Column(nullable = false)
    private String lastName;

    private String phoneNumber;

    private String studentNumber;

    private String staffNumber;

    // --- Student profile fields ---
    private String course;
    private String yearOfStudy;
    private String faculty;
    private String campus;

    // --- Staff profile fields ---
    private String department;
    private String officeLocation;
    private String officeHoursMonday;
    private String officeHoursTuesday;
    private String officeHoursWednesday;
    private String officeHoursThursday;
    private String officeHoursFriday;
    private String officeHoursNotes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.PENDING;

    private LocalDateTime createdAt;
    private LocalDateTime approvedAt;
    private Long approvedBy;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
        if (status == null) status = Status.PENDING;
    }

    // --- Getters and setters ---

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }

    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public String getPhoneNumber() { return phoneNumber; }
    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }

    public String getStudentNumber() { return studentNumber; }
    public void setStudentNumber(String studentNumber) { this.studentNumber = studentNumber; }

    public String getStaffNumber() { return staffNumber; }
    public void setStaffNumber(String staffNumber) { this.staffNumber = staffNumber; }

    public String getCourse() { return course; }
    public void setCourse(String course) { this.course = course; }

    public String getYearOfStudy() { return yearOfStudy; }
    public void setYearOfStudy(String yearOfStudy) { this.yearOfStudy = yearOfStudy; }

    public String getFaculty() { return faculty; }
    public void setFaculty(String faculty) { this.faculty = faculty; }

    public String getCampus() { return campus; }
    public void setCampus(String campus) { this.campus = campus; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public String getOfficeLocation() { return officeLocation; }
    public void setOfficeLocation(String officeLocation) { this.officeLocation = officeLocation; }

    public String getOfficeHoursMonday() { return officeHoursMonday; }
    public void setOfficeHoursMonday(String v) { this.officeHoursMonday = v; }

    public String getOfficeHoursTuesday() { return officeHoursTuesday; }
    public void setOfficeHoursTuesday(String v) { this.officeHoursTuesday = v; }

    public String getOfficeHoursWednesday() { return officeHoursWednesday; }
    public void setOfficeHoursWednesday(String v) { this.officeHoursWednesday = v; }

    public String getOfficeHoursThursday() { return officeHoursThursday; }
    public void setOfficeHoursThursday(String v) { this.officeHoursThursday = v; }

    public String getOfficeHoursFriday() { return officeHoursFriday; }
    public void setOfficeHoursFriday(String v) { this.officeHoursFriday = v; }

    public String getOfficeHoursNotes() { return officeHoursNotes; }
    public void setOfficeHoursNotes(String notes) { this.officeHoursNotes = notes; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getApprovedAt() { return approvedAt; }
    public void setApprovedAt(LocalDateTime approvedAt) { this.approvedAt = approvedAt; }

    public Long getApprovedBy() { return approvedBy; }
    public void setApprovedBy(Long approvedBy) { this.approvedBy = approvedBy; }
}