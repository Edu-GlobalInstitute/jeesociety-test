'use client';

import { WHATSAPP_COMMUNITY_URL } from '@jee/shared/config';

/**
 * The community invite, shown only after payment.
 *
 * Both paid states render this -- the one before the paper opens and the one
 * on exam day -- because a student who paid in November and a student arriving
 * on the morning are both people we want in the group, and a student who
 * dismissed it once has no other way back to it.
 *
 * Deliberate choices:
 *
 *   `target="_blank"` with `rel="noopener noreferrer"`. WhatsApp opens in its
 *   own app or tab; without this, a student on a phone leaves the registration
 *   page and loses the waiting-room link they were just given. noopener is not
 *   decoration -- without it the opened page gets a handle on this one through
 *   window.opener and can navigate it somewhere else.
 *
 *   It renders nothing when the URL is empty, so clearing the constant while
 *   rotating a link removes the button rather than shipping one that leads
 *   nowhere.
 *
 *   The wording says "follow the channel", not "join the community", because
 *   the destination is a broadcast channel: students receive updates there
 *   and cannot post or see each other. Promising a community and delivering
 *   a one-way feed is a small lie that costs trust on the first visit.
 *
 *   Secondary styling, not the gold button. On these screens the primary
 *   action is opening the waiting room; the community is an invitation, and
 *   two gold buttons would make a student guess which one registers them.
 */
export function WhatsAppInvite() {
  if (!WHATSAPP_COMMUNITY_URL) return null;
  return (
    <div className="reg__community">
      <p className="reg__community-why">
        Follow the WhatsApp channel. Updates about the day, what to have ready, and
        the result announcement all go out here first.
      </p>
      <a
        className="reg__wa"
        href={WHATSAPP_COMMUNITY_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg
          className="reg__wa-icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path
            fill="currentColor"
            d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.87 9.87 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.23 8.23 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.83 2.41a8.19 8.19 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.14.16-.29.18-.53.06-.25-.13-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.47-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.22-.17-.47-.29Z"
          />
        </svg>
        Follow the WhatsApp channel
      </a>
    </div>
  );
}
