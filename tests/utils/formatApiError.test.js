import { isHtmlResponse, extractTextFromHtml } from "@/utils/formatApiError";

describe("formatApiError helpers", () => {
  test("isHtmlResponse detects HTML error pages and ignores plain/empty text", () => {
    expect(
      isHtmlResponse('<!DOCTYPE html><html><head><title>Service Suspended</title></head><body>Suspended</body></html>')
    ).toBe(true);
    expect(isHtmlResponse("<html><body>502 Bad Gateway</body></html>")).toBe(true);
    expect(isHtmlResponse("Invalid credentials")).toBe(false);
    expect(isHtmlResponse("")).toBe(false);
    expect(isHtmlResponse(null)).toBe(false);
  });

  test("extractTextFromHtml extracts readable body/title text without HTML tags", () => {
    expect(
      extractTextFromHtml(
        '<!DOCTYPE html><html lang="en"><head><title>Service Suspended</title></head><body>This service has been suspended by its owner.</body></html>'
      )
    ).toBe("This service has been suspended by its owner.");
    expect(extractTextFromHtml("<html><body>502 Bad Gateway</body></html>")).toBe("502 Bad Gateway");
    expect(extractTextFromHtml("<html><head><title>Bad Request</title></head><body></body></html>")).toBe(
      "Bad Request"
    );
    expect(extractTextFromHtml("<html><body><script>alert(1)</script></body></html>")).toBeNull();
    expect(extractTextFromHtml(null)).toBeNull();
  });
});
