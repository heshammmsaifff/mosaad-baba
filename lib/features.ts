/**
 * Feature switches shared by the dashboard UI and the server actions.
 * Plain module (no server-only) so both sides read the same value.
 */

/**
 * Product video uploads. Off: videos were posted through the Server Action
 * body, which the hosting platform caps far below a phone video's size, so the
 * upload never succeeded. Turn back on once uploads go straight from the
 * browser to Cloudinary (signed) and video delivery is tuned for bandwidth.
 */
export const VIDEO_UPLOADS_ENABLED = false;
