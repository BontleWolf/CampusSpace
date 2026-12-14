package com.campus.campus_space.community;

import com.campus.campus_space.audit.AuditService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/community")
public class CommunityController {

    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final PostLikeRepository likeRepository;
    private final AuditService auditService;

    public CommunityController(PostRepository postRepository,
                               CommentRepository commentRepository,
                               PostLikeRepository likeRepository,
                               AuditService auditService) {
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.likeRepository = likeRepository;
        this.auditService = auditService;
    }

    // ---------- List all posts with like counts + my like status ----------
    @GetMapping("/posts")
    public ResponseEntity<List<Map<String, Object>>> getAllPosts(Authentication auth) {
        Long currentUserId = (Long) auth.getCredentials();
        List<Post> posts = postRepository.findAllByOrderByCreatedAtDesc();

        List<Map<String, Object>> result = new ArrayList<>();
        for (Post p : posts) {
            result.add(enrichPost(p, currentUserId));
        }
        return ResponseEntity.ok(result);
    }

    @GetMapping("/posts/{id}")
    public ResponseEntity<?> getPost(@PathVariable Long id, Authentication auth) {
        Optional<Post> opt = postRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();
        Long uid = (Long) auth.getCredentials();
        return ResponseEntity.ok(enrichPost(opt.get(), uid));
    }

    // ---------- Create post (students + staff + admin) ----------
    @PostMapping("/posts")
    public ResponseEntity<?> createPost(@RequestBody Post post, Authentication auth) {
        if (post.getContent() == null || post.getContent().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Content is required"));
        }
        if (post.getContent().length() > 5000) {
            return ResponseEntity.badRequest().body(Map.of("message", "Post too long (max 5000)"));
        }

        Long userId = (Long) auth.getCredentials();
        String role = auth.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "")).orElse("STUDENT");

        post.setAuthorId(userId);
        post.setAuthorName(auth.getName());
        post.setAuthorRole(role);
        if (post.getCategory() == null) post.setCategory("GENERAL");

        Post saved = postRepository.save(post);
        return ResponseEntity.ok(enrichPost(saved, userId));
    }

    // ---------- Delete post (author or admin) ----------
    @DeleteMapping("/posts/{id}")
    @Transactional
    public ResponseEntity<?> deletePost(@PathVariable Long id, Authentication auth) {
        Optional<Post> opt = postRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        Post post = opt.get();
        Long userId = (Long) auth.getCredentials();
        String role = auth.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "")).orElse("STUDENT");

        if (!post.getAuthorId().equals(userId) && !"ADMIN".equals(role)) {
            auditService.logFailure(
                "POST_DELETE_DENIED", "POST", id,
                "Attempted to delete post by " + post.getAuthorName(),
                "Not author or admin"
            );
            return ResponseEntity.status(403).body(Map.of("message", "Only the author or an admin can delete"));
        }

        String author = post.getAuthorName();
        String preview = post.getContent() != null && post.getContent().length() > 60
                ? post.getContent().substring(0, 60) + "…"
                : post.getContent();

        commentRepository.deleteByPostId(id);
        likeRepository.deleteByPostId(id);
        postRepository.deleteById(id);

        auditService.log(
            "POST_DELETED", "POST", id,
            "Deleted post by " + author + ": \"" + preview + "\""
        );

        return ResponseEntity.ok(Map.of("message", "Post deleted"));
    }

    // ---------- Like / Unlike ----------
    @PostMapping("/posts/{id}/like")
    public ResponseEntity<?> toggleLike(@PathVariable Long id, Authentication auth) {
        Optional<Post> opt = postRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        Long userId = (Long) auth.getCredentials();
        Optional<PostLike> existing = likeRepository.findByPostIdAndUserId(id, userId);

        if (existing.isPresent()) {
            likeRepository.delete(existing.get());
            return ResponseEntity.ok(Map.of(
                    "liked", false,
                    "count", likeRepository.countByPostId(id)
            ));
        } else {
            PostLike like = new PostLike();
            like.setPostId(id);
            like.setUserId(userId);
            likeRepository.save(like);
            return ResponseEntity.ok(Map.of(
                    "liked", true,
                    "count", likeRepository.countByPostId(id)
            ));
        }
    }

    // ---------- Comments ----------
    @GetMapping("/posts/{id}/comments")
    public ResponseEntity<?> getComments(@PathVariable Long id) {
        if (!postRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(commentRepository.findByPostIdOrderByCreatedAtAsc(id));
    }

    @PostMapping("/posts/{id}/comments")
    public ResponseEntity<?> addComment(@PathVariable Long id,
                                        @RequestBody Comment comment,
                                        Authentication auth) {
        if (!postRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        if (comment.getContent() == null || comment.getContent().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Comment is required"));
        }

        Long userId = (Long) auth.getCredentials();
        comment.setPostId(id);
        comment.setAuthorId(userId);
        comment.setAuthorName(auth.getName());

        Comment saved = commentRepository.save(comment);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/comments/{id}")
    public ResponseEntity<?> deleteComment(@PathVariable Long id, Authentication auth) {
        Optional<Comment> opt = commentRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        Comment c = opt.get();
        Long userId = (Long) auth.getCredentials();
        String role = auth.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "")).orElse("STUDENT");

        if (!c.getAuthorId().equals(userId) && !"ADMIN".equals(role)) {
            return ResponseEntity.status(403).body(Map.of("message", "Only the author or an admin can delete"));
        }

        commentRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Comment deleted"));
    }

    // ---------- Helper ----------
    private Map<String, Object> enrichPost(Post p, Long currentUserId) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", p.getId());
        m.put("authorId", p.getAuthorId());
        m.put("authorName", p.getAuthorName());
        m.put("authorRole", p.getAuthorRole());
        m.put("category", p.getCategory());
        m.put("content", p.getContent());
        m.put("createdAt", p.getCreatedAt());
        m.put("likeCount", likeRepository.countByPostId(p.getId()));
        m.put("commentCount", commentRepository.countByPostId(p.getId()));
        m.put("likedByMe", likeRepository.findByPostIdAndUserId(p.getId(), currentUserId).isPresent());
        return m;
    }
}