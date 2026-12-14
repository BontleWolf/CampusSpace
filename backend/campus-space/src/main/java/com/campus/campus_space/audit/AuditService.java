package com.campus.campus_space.audit;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Service
public class AuditService {

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    /** Log a successful action. Call AFTER the action succeeds. */
    public void log(String action, String targetType, Long targetId, String description) {
        write(action, targetType, targetId, description, true, null);
    }

    /** Log a failed action. Call in catch blocks or on authorization failure. */
    public void logFailure(String action, String targetType, Long targetId,
                           String description, String errorMessage) {
        write(action, targetType, targetId, description, false, errorMessage);
    }

    private void write(String action, String targetType, Long targetId,
                       String description, boolean success, String error) {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();

            AuditLog entry = new AuditLog();
            entry.setAction(action);
            entry.setTargetType(targetType);
            entry.setTargetId(targetId);
            entry.setDescription(description);
            entry.setSuccess(success);
            entry.setErrorMessage(error);

            if (auth != null && auth.getCredentials() instanceof Long userId) {
                entry.setActorId(userId);
                entry.setActorName(auth.getName());
                entry.setActorRole(auth.getAuthorities().stream()
                        .findFirst()
                        .map(a -> a.getAuthority().replace("ROLE_", ""))
                        .orElse("UNKNOWN"));
            } else {
                entry.setActorId(0L);
                entry.setActorName("anonymous");
                entry.setActorRole("ANONYMOUS");
            }

            HttpServletRequest req = currentRequest();
            if (req != null) {
                entry.setIpAddress(clientIp(req));
                String ua = req.getHeader("User-Agent");
                entry.setUserAgent(ua != null && ua.length() > 300 ? ua.substring(0, 300) : ua);
            }

            repository.save(entry);
        } catch (Exception e) {
            // NEVER let audit logging break the main request
            System.err.println("Audit log failed: " + e.getMessage());
        }
    }

    private HttpServletRequest currentRequest() {
        var attrs = RequestContextHolder.getRequestAttributes();
        if (attrs instanceof ServletRequestAttributes sra) return sra.getRequest();
        return null;
    }

    private String clientIp(HttpServletRequest req) {
        String xff = req.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) return xff.split(",")[0].trim();
        return req.getRemoteAddr();
    }
}