package com.campus.campus_space.marketplace;

import com.campus.campus_space.audit.AuditService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/marketplace")
public class ListingController {

    private final ListingRepository listingRepository;
    private final AuditService auditService;

    public ListingController(ListingRepository listingRepository,
                             AuditService auditService) {
        this.listingRepository = listingRepository;
        this.auditService = auditService;
    }

    @GetMapping("/listings")
    public ResponseEntity<List<Listing>> getAll() {
        return ResponseEntity.ok(listingRepository.findAllByOrderByCreatedAtDesc());
    }

    @GetMapping("/listings/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        Optional<Listing> opt = listingRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(opt.get());
    }

    @PostMapping("/listings")
    public ResponseEntity<?> create(@RequestBody Listing listing, Authentication auth) {
        if (listing.getTitle() == null || listing.getTitle().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Title is required"));
        }
        if (listing.getPrice() == null || listing.getPrice() < 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Valid price is required"));
        }
        if (listing.getCategory() == null || listing.getCategory().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Category is required"));
        }

        Long userId = (Long) auth.getCredentials();
        listing.setSellerId(userId);
        listing.setSellerName(auth.getName());
        if (listing.getSold() == null) listing.setSold(false);

        Listing saved = listingRepository.save(listing);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/listings/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Listing updated, Authentication auth) {
        Optional<Listing> opt = listingRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        Listing listing = opt.get();
        Long userId = (Long) auth.getCredentials();
        String role = auth.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "")).orElse("STUDENT");

        if (!listing.getSellerId().equals(userId) && !"ADMIN".equals(role)) {
            return ResponseEntity.status(403).body(Map.of("message", "Only the seller can edit"));
        }

        if (updated.getTitle() != null) listing.setTitle(updated.getTitle());
        if (updated.getDescription() != null) listing.setDescription(updated.getDescription());
        if (updated.getPrice() != null) listing.setPrice(updated.getPrice());
        if (updated.getCategory() != null) listing.setCategory(updated.getCategory());
        if (updated.getCondition() != null) listing.setCondition(updated.getCondition());
        if (updated.getContact() != null) listing.setContact(updated.getContact());
        if (updated.getSold() != null) listing.setSold(updated.getSold());

        Listing saved = listingRepository.save(listing);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/listings/{id}/sold")
    public ResponseEntity<?> toggleSold(@PathVariable Long id, Authentication auth) {
        Optional<Listing> opt = listingRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        Listing listing = opt.get();
        Long userId = (Long) auth.getCredentials();
        String role = auth.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "")).orElse("STUDENT");

        if (!listing.getSellerId().equals(userId) && !"ADMIN".equals(role)) {
            return ResponseEntity.status(403).body(Map.of("message", "Only the seller can mark sold"));
        }

        listing.setSold(!Boolean.TRUE.equals(listing.getSold()));
        listingRepository.save(listing);

        return ResponseEntity.ok(Map.of("sold", listing.getSold()));
    }

    @DeleteMapping("/listings/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, Authentication auth) {
        Optional<Listing> opt = listingRepository.findById(id);
        if (opt.isEmpty()) return ResponseEntity.notFound().build();

        Listing listing = opt.get();
        Long userId = (Long) auth.getCredentials();
        String role = auth.getAuthorities().stream().findFirst()
                .map(a -> a.getAuthority().replace("ROLE_", "")).orElse("STUDENT");

        if (!listing.getSellerId().equals(userId) && !"ADMIN".equals(role)) {
            auditService.logFailure(
                "LISTING_DELETE_DENIED", "LISTING", id,
                "Attempted to delete listing \"" + listing.getTitle() + "\"",
                "Not seller or admin"
            );
            return ResponseEntity.status(403).body(Map.of("message", "Only the seller or admin can delete"));
        }

        String title = listing.getTitle();
        listingRepository.deleteById(id);

        auditService.log(
            "LISTING_DELETED", "LISTING", id,
            "Deleted listing \"" + title + "\""
        );

        return ResponseEntity.ok(Map.of("message", "Listing deleted"));
    }
}