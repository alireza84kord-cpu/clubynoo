# CLUBYNO Clean Core Rebuild

## Guardrails
- Preserve the existing Supabase project and user data; no destructive database reset.
- Keep the independent admin application and its authorization boundary.
- Keep username/password onboarding through the existing trusted Edge Function.
- Do not claim a feature is complete until it passes the two-account acceptance test.
- The redesign branch is isolated from production until the acceptance suite passes.

## Product structure
1. Messenger: private chats, groups, channels, attachments, voice messages, receipts, presence and calls.
2. Clubyno social: stories, feed posts, media, likes, comments, follows, discovery and profiles.
3. Trust & safety: block, report, moderation queue and account restrictions.
4. Separate admin console: user lookup, reports, moderation actions and operational metrics.

## Delivery sequence
- Phase 0: baseline inventory, isolate rebuild branch, define acceptance tests.
- Phase 1: one navigation model and clean responsive shell; remove competing legacy style layers.
- Phase 2: stabilize auth, direct chat, group/channel creation, membership and message delivery.
- Phase 3: social feed, stories, profiles, follows and interactions.
- Phase 4: moderation, admin permissions and audit trail.
- Phase 5: calls, reliability, accessibility, performance and deployment verification.

## Release gate
A release requires two independent accounts and tests for signup/login/logout/session restore, DM creation, group/channel creation and joining, text/media/voice messages, social post/story/like/comment/follow, block/report, admin authorization, mobile layout and browser console/network errors.
