package com.devlens.learn.service;

import com.devlens.learn.entity.LearnContentItem;
import com.devlens.learn.entity.LearnTopic;
import com.devlens.learn.repository.LearnContentItemRepository;
import com.devlens.learn.repository.LearnTopicRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Resolves and persists exact video/lesson durations (in seconds) from timestamped URLs,
 * uploaded media metadata, and public YouTube watch metadata.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class VideoDurationService {

    private static final Pattern YOUTUBE_ID_PATTERN = Pattern.compile(
            "(?:youtu\\.be/|youtube\\.com/(?:embed/|shorts/|.*[?&]v=))([a-zA-Z0-9_-]{6,20})"
    );
    private static final Pattern START_PARAM_PATTERN = Pattern.compile("[?&](?:t|start)=([0-9hms]+)", Pattern.CASE_INSENSITIVE);
    private static final Pattern END_PARAM_PATTERN = Pattern.compile("[?&]end=([0-9hms]+)", Pattern.CASE_INSENSITIVE);
    private static final Pattern TOKEN_HMS_PATTERN = Pattern.compile("(\\d+)\\s*([hms])", Pattern.CASE_INSENSITIVE);
    private static final Pattern YOUTUBE_LENGTH_SECONDS_PATTERN = Pattern.compile("\"lengthSeconds\"\\s*:\\s*\"?(\\d+)\"?");
    private static final Pattern YOUTUBE_APPROX_MS_PATTERN = Pattern.compile("\"approxDurationMs\"\\s*:\\s*\"?(\\d+)\"?");

    private final LearnContentItemRepository contentItemRepository;
    private final LearnTopicRepository topicRepository;
    private final Set<String> failedVideoIds = ConcurrentHashMap.newKeySet();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    /**
     * Resolves exact playable seconds for a video URL, prioritizing explicit segment bounds,
     * then admin-provided duration (e.g. uploaded MP4 metadata), then YouTube metadata.
     */
    public Integer resolveVideoDurationSeconds(String url, Integer explicitDurationSeconds) {
        Integer segmentSeconds = extractUrlSegmentDurationSeconds(url);
        if (segmentSeconds != null && segmentSeconds > 0) {
            return segmentSeconds;
        }
        if (explicitDurationSeconds != null && explicitDurationSeconds > 0) {
            return explicitDurationSeconds;
        }
        String videoId = extractYouTubeId(url);
        if (videoId == null) {
            return null;
        }
        Integer fullLength = fetchYouTubeDurationSeconds(videoId);
        if (fullLength == null || fullLength <= 0) {
            return null;
        }
        int start = extractStartTimeSeconds(url);
        return fullLength > start ? (fullLength - start) : fullLength;
    }

    /**
     * Returns segment duration when URL has explicit start/t and end bounds with end > start.
     */
    public Integer extractUrlSegmentDurationSeconds(String url) {
        if (url == null || url.isBlank()) return null;
        Matcher endMatcher = END_PARAM_PATTERN.matcher(url);
        if (!endMatcher.find()) return null;
        int endSec = parseTimeTokenToSeconds(endMatcher.group(1));
        int startSec = extractStartTimeSeconds(url);
        return endSec > startSec ? (endSec - startSec) : null;
    }

    public int extractStartTimeSeconds(String url) {
        if (url == null || url.isBlank()) return 0;
        Matcher startMatcher = START_PARAM_PATTERN.matcher(url);
        if (!startMatcher.find()) return 0;
        return parseTimeTokenToSeconds(startMatcher.group(1));
    }

    public static int parseTimeTokenToSeconds(String token) {
        if (token == null || token.isBlank()) return 0;
        String clean = token.trim().toLowerCase();
        if (clean.matches("^\\d+s?$")) {
            return Integer.parseInt(clean.replace("s", ""));
        }
        int total = 0;
        Matcher m = TOKEN_HMS_PATTERN.matcher(clean);
        while (m.find()) {
            int val = Integer.parseInt(m.group(1));
            switch (m.group(2)) {
                case "h" -> total += val * 3600;
                case "m" -> total += val * 60;
                case "s" -> total += val;
            }
        }
        return total;
    }

    public static String extractYouTubeId(String url) {
        if (url == null || url.isBlank()) return null;
        Matcher m = YOUTUBE_ID_PATTERN.matcher(url);
        return m.find() ? m.group(1) : null;
    }

    /**
     * Parses YouTube watch page HTML for exact duration in seconds.
     */
    static Integer parseYouTubeLengthSeconds(String html) {
        if (html == null || html.isBlank()) return null;
        Matcher m = YOUTUBE_LENGTH_SECONDS_PATTERN.matcher(html);
        if (m.find()) {
            try {
                int secs = Integer.parseInt(m.group(1));
                if (secs > 0) return secs;
            } catch (NumberFormatException ignored) {}
        }
        Matcher msMatcher = YOUTUBE_APPROX_MS_PATTERN.matcher(html);
        if (msMatcher.find()) {
            try {
                long ms = Long.parseLong(msMatcher.group(1));
                if (ms >= 1000L) return (int) Math.round(ms / 1000.0);
            } catch (NumberFormatException ignored) {}
        }
        return null;
    }

    protected Integer fetchYouTubeDurationSeconds(String videoId) {
        if (videoId == null || failedVideoIds.contains(videoId)) return null;
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://www.youtube.com/watch?v=" + videoId))
                    .timeout(Duration.ofSeconds(3))
                    .header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")
                    .header("Accept-Language", "en-US,en;q=0.9")
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                Integer secs = parseYouTubeLengthSeconds(response.body());
                if (secs != null && secs > 0) {
                    return secs;
                }
            }
        } catch (Exception e) {
            log.debug("Unable to fetch YouTube duration for video {}: {}", videoId, e.getMessage());
        }
        failedVideoIds.add(videoId);
        return null;
    }

    /**
     * Resolves missing durationSeconds for direct VIDEO content items (first segment bounds,
     * then bounded parallel YouTube metadata fetches) and persists updates to DB.
     */
    @Transactional
    public int syncMissingVideoDurations(Collection<LearnContentItem> items, int maxRemoteFetches) {
        if (items == null || items.isEmpty()) return 0;

        List<LearnContentItem> dirtyItems = new ArrayList<>();
        List<LearnContentItem> remoteQueue = new ArrayList<>();

        for (LearnContentItem item : items) {
            if (!"VIDEO".equalsIgnoreCase(item.getType())) continue;
            if (item.getDurationSeconds() != null && item.getDurationSeconds() > 0) continue;

            Integer segSecs = extractUrlSegmentDurationSeconds(item.getContentUrl());
            if (segSecs != null && segSecs > 0) {
                item.setDurationSeconds(segSecs);
                dirtyItems.add(item);
            } else if (extractYouTubeId(item.getContentUrl()) != null && remoteQueue.size() < maxRemoteFetches) {
                remoteQueue.add(item);
            }
        }

        if (!remoteQueue.isEmpty()) {
            ExecutorService pool = Executors.newFixedThreadPool(Math.min(6, remoteQueue.size()));
            try {
                List<Future<?>> futures = new ArrayList<>();
                for (LearnContentItem item : remoteQueue) {
                    futures.add(pool.submit(() -> {
                        Integer secs = resolveVideoDurationSeconds(item.getContentUrl(), null);
                        if (secs != null && secs > 0) {
                            item.setDurationSeconds(secs);
                            synchronized (dirtyItems) {
                                dirtyItems.add(item);
                            }
                        }
                    }));
                }
                for (Future<?> f : futures) {
                    try {
                        f.get(4, TimeUnit.SECONDS);
                    } catch (Exception ignored) {}
                }
            } finally {
                pool.shutdownNow();
            }
        }

        if (dirtyItems.isEmpty()) return 0;

        contentItemRepository.saveAll(dirtyItems);
        Set<UUID> touchedTopicIds = new HashSet<>();
        for (LearnContentItem item : dirtyItems) {
            if (item.getTopicId() != null) touchedTopicIds.add(item.getTopicId());
        }
        for (UUID tid : touchedTopicIds) {
            syncTopicDuration(tid);
        }
        return dirtyItems.size();
    }

    /**
     * Keeps learn_topics.duration_seconds synchronized with the sum of its direct VIDEO durations.
     */
    @Transactional
    public void syncTopicDuration(UUID topicId) {
        if (topicId == null) return;
        Optional<LearnTopic> topicOpt = topicRepository.findById(topicId);
        if (topicOpt.isEmpty()) return;

        List<LearnContentItem> items = contentItemRepository.findByTopicIdOrderByOrderIndexAsc(topicId);
        int videoTotal = items.stream()
                .filter(i -> "VIDEO".equalsIgnoreCase(i.getType()))
                .map(LearnContentItem::getDurationSeconds)
                .filter(Objects::nonNull)
                .filter(d -> d > 0)
                .mapToInt(Integer::intValue)
                .sum();

        LearnTopic topic = topicOpt.get();
        topic.setDurationSeconds(videoTotal > 0 ? videoTotal : null);
        topicRepository.save(topic);
    }
}
