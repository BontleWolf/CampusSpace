package com.campus.campus_space.marketplace;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ListingRepository extends JpaRepository<Listing, Long> {
    List<Listing> findAllByOrderByCreatedAtDesc();
    List<Listing> findBySellerId(Long sellerId);
}
