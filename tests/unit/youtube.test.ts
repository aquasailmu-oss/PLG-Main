import { describe, expect, it } from "vitest";
import { parseYouTubeId, youTubeEmbedUrl } from "@/lib/youtube";

const ID = "dQw4w9WgXcQ";

describe("parseYouTubeId", () => {
  it.each([
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&t=42s`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube.com/live/${ID}?feature=share`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `  https://youtu.be/${ID}  `,
  ])("reads %s", (url) => expect(parseYouTubeId(url)).toBe(ID));

  it.each([
    "",
    "not a link",
    `https://vimeo.com/${ID}`,
    `https://youtube.com.evil.example/watch?v=${ID}`,
    `https://evil.example/?u=youtube.com/watch?v=${ID}`,
    "https://youtu.be/tooshort",
    `https://youtu.be/${ID}extra`,
    `javascript:alert("${ID}")`,
    "https://www.youtube.com/@channel",
  ])("rejects %s", (url) => expect(parseYouTubeId(url)).toBeNull());

  it("embeds on the privacy domain", () => {
    expect(new URL(youTubeEmbedUrl(ID)).hostname).toBe("www.youtube-nocookie.com");
  });
});
