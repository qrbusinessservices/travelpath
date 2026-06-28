# Deployment Notes

**Designed and documented by Premsingh Padya**

## HTTPS requirement

Service workers and installable Progressive Web App behaviour require a secure context in normal deployment. GitHub Pages supplies HTTPS. During development, browsers also permit service workers on `localhost`.

## Publishing an update

1. Run `npm run check`.
2. Walk and verify changed routes.
3. Update the `CACHE_VERSION` constant in `service-worker.js`.
4. Commit and push all changed files.
5. Open the live site and confirm the new service worker installs.
6. Test once online and once offline.

## Why JSON uses network-first caching

Floor-plan corrections should reach customers quickly. The service worker therefore tries the network first for JSON configuration and falls back to the cached copy only when the network is unavailable. Static CSS, JavaScript, icons, and reference maps use cache-first behaviour.

## Query parameters for future QR markers

The app understands these optional parameters:

```text
?start=elevator-lobby&unit=A101
```

Version 1 uses the parameter only to remember a starting-point ID and prefill a unit. A future release can put location-specific QR codes at intersections and use the parameter as the actual graph start node.
