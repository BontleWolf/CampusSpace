package com.campus.campus_space.news;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import com.campus.campus_space.audit.AuditService;

@RestController
@RequestMapping("/api/news")
public class NewsController {

    private final NewsPostRepository newsRepository;
    private final AuditService auditService;

    public NewsController(NewsPostRepository newsRepository, AuditService auditService) {
        this.newsRepository = newsRepository;
        this.auditService = auditService;
    }

    // List all news (pinned first, then newest)
    @GetMapping
    public ResponseEntity<List<NewsPost>> getAll() {
        return ResponseEntity.ok(newsRepository.findAllByOrderByPinnedDescCreatedAtDesc());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        Optional<NewsPost> opt = newsRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(opt.get());
    }

    // Create news (STAFF or ADMIN only — enforced in SecurityConfig)
    @PostMapping
    public ResponseEntity<?> create(@RequestBody NewsPost post, Authentication auth) {
        if (post.getTitle() == null || post.getTitle().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Title is required"));
        }
        if (post.getContent() == null || post.getContent().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Content is required"));
        }

        Long userId = (Long) auth.getCredentials();
        post.setAuthorId(userId);
        post.setAuthorName(auth.getName());
        if (post.getPinned() == null) post.setPinned(false);

        NewsPost saved = newsRepository.save(post);

        auditService.log(
            "NEWS_CREATED", "NEWS", saved.getId(),
            "Published news \"" + saved.getTitle() + "\""
        );

        return ResponseEntity.ok(saved);
    }

    // Update (creator or admin)
    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id,
                                    @RequestBody NewsPost updated,
                                    Authentication auth) {
        Optional<NewsPost> opt = newsRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        NewsPost post = opt.get();
        Long userId = (Long) auth.getCredentials();
        String role = auth.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "")).orElse("STUDENT");

        if (!post.getAuthorId().equals(userId) && !"ADMIN".equals(role)) {
            return ResponseEntity.status(403).body(Map.of("message", "Only the author or an admin can edit"));
        }

        if (updated.getTitle() != null) post.setTitle(updated.getTitle());
        if (updated.getContent() != null) post.setContent(updated.getContent());
        if (updated.getCategory() != null) post.setCategory(updated.getCategory());
        if (updated.getPinned() != null) post.setPinned(updated.getPinned());

        NewsPost saved = newsRepository.save(post);

        auditService.log(
            "NEWS_UPDATED", "NEWS", saved.getId(),
            "Updated news \"" + saved.getTitle() + "\""
        );

        return ResponseEntity.ok(saved);
    }

    // Toggle pin (author or admin)
    @PostMapping("/{id}/pin")
    public ResponseEntity<?> togglePin(@PathVariable Long id, Authentication auth) {
        Optional<NewsPost> opt = newsRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        NewsPost post = opt.get();
        Long userId = (Long) auth.getCredentials();
        String role = auth.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "")).orElse("STUDENT");

        if (!post.getAuthorId().equals(userId) && !"ADMIN".equals(role)) {
            return ResponseEntity.status(403).body(Map.of("message", "Only the author or an admin can pin"));
        }

        post.setPinned(!Boolean.TRUE.equals(post.getPinned()));
        NewsPost saved = newsRepository.save(post);

        auditService.log(
            "NEWS_PINNED", "NEWS", saved.getId(),
            "Pinned news \"" + saved.getTitle() + "\""
        );

        return ResponseEntity.ok(Map.of(
                "message", "Pin toggled",
                "pinned", saved.getPinned()
        ));
    }

    // Delete (author or admin)
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, Authentication auth) {
        Optional<NewsPost> opt = newsRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        NewsPost post = opt.get();
        Long userId = (Long) auth.getCredentials();
        String role = auth.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "")).orElse("STUDENT");

        if (!post.getAuthorId().equals(userId) && !"ADMIN".equals(role)) {
            return ResponseEntity.status(403).body(Map.of("message", "Only the author or an admin can delete"));
        }

        String title = post.getTitle();
        newsRepository.deleteById(id);

        auditService.log(
            "NEWS_DELETED", "NEWS", id,
            "Deleted news \"" + title + "\""
        );

        return ResponseEntity.ok(Map.of("message", "News deleted"));
    }
}