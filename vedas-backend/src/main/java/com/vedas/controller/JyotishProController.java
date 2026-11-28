package com.vedas.controller;

import com.vedas.dto.JyotishProDtos.*;
import com.vedas.service.AstronomicalEphemerisService;
import com.vedas.service.PlaceSearchService;
import com.vedas.service.PlaceSearchService.PlaceResult;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/jyotish")
public class JyotishProController {

    private final AstronomicalEphemerisService ephemerisService;
    private final PlaceSearchService placeSearchService;

    public JyotishProController(
            AstronomicalEphemerisService ephemerisService,
            PlaceSearchService placeSearchService) {
        this.ephemerisService = ephemerisService;
        this.placeSearchService = placeSearchService;
    }

    @GetMapping("/places")
    public List<PlaceResult> places(@RequestParam(required = false, defaultValue = "") String q) {
        return placeSearchService.search(q);
    }

    @PostMapping("/kundli")
    public KundliResponse kundli(@RequestBody KundliRequest request) {
        return ephemerisService.computeKundli(request);
    }

    @PostMapping("/milan")
    public MilanResponse milan(@RequestBody MilanRequest request) {
        return ephemerisService.computeKundliMilan(request);
    }

    @GetMapping("/panchang")
    public DetailedPanchangResponse detailedPanchang(
            @RequestParam(required = false) String date,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude) {
        return ephemerisService.computeDetailedPanchang(date, latitude, longitude);
    }
}
