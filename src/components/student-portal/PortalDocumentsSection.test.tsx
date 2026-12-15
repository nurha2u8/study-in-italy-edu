import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DEFAULT_DOCUMENT_CHECKLIST } from "@/lib/student-store";
import { MAX_STUDENT_DOCUMENT_BYTES } from "@/lib/student-documents";
import type { StudentUploadedDocument } from "@/lib/student-journey";
import { PortalDocumentsSection } from "./PortalDocumentsSection";

// A minimal XMLHttpRequest stand-in: no network, records what would be sent.
type Sent = { method: string; url: string; withCredentials: boolean; category: string | null; filename: string | undefined };
const sent: Sent[] = [];
let nextResponse: { status: number; body: unknown } = { status: 201, body: { ok: true } };

class FakeXHR {
  upload: { onprogress?: (e: { lengthComputable: boolean; loaded: number; total: number }) => void } = {};
  status = 0;
  responseText = "";
  withCredentials = false;
  onload?: () => void;
  onerror?: () => void;
  private method = "";
  private url = "";
  open(method: string, url: string) {
    this.method = method;
    this.url = url;
  }
  send(form: FormData) {
    const file = form.get("file") as File | null;
    sent.push({ method: this.method, url: this.url, withCredentials: this.withCredentials, category: form.get("category") as string | null, filename: file?.name });
    this.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 });
    this.status = nextResponse.status;
    this.responseText = JSON.stringify(nextResponse.body);
    queueMicrotask(() => this.onload?.());
  }
}

const uploaded: StudentUploadedDocument[] = [
  {
    id: "u1",
    document_category: "academic",
    original_filename: "transcript-synthetic.pdf",
    mime_type: "application/pdf",
    file_size_bytes: 1024 * 1024,
    upload_status: "uploaded",
    review_status: "rejected",
    review_note: "Page 2 is missing.",
    uploaded_at: "2026-12-13T10:00:00.000Z",
  },
];

function setup(state: "ready" | "unavailable" = "ready") {
  const props = {
    documents: DEFAULT_DOCUMENT_CHECKLIST.slice(0, 3),
    onSubmitExternalLink: vi.fn(async () => {}),
    uploads: uploaded,
    uploadsState: state,
    onUploaded: vi.fn(),
    onSessionExpired: vi.fn(),
  } as const;
  render(<PortalDocumentsSection {...props} />);
  return props;
}

const chooseFile = (file: File) => fireEvent.change(screen.getByLabelText("File"), { target: { files: [file] } });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sent.length = 0;
});

describe("PortalDocumentsSection", () => {
  it("lists only safe metadata with review states and staff notes", () => {
    setup();
    expect(screen.getByText("transcript-synthetic.pdf")).toBeTruthy();
    expect(screen.getByText("New copy needed")).toBeTruthy();
    expect(screen.getByText(/Page 2 is missing\./)).toBeTruthy();
    expect(document.body.innerHTML).not.toMatch(/drive_file_id|drive\.google\.com\/file/);
  });

  it("rejects wrong types and oversized files before any request", () => {
    vi.stubGlobal("XMLHttpRequest", FakeXHR);
    setup();
    chooseFile(new File(["x"], "notes.docx", { type: "application/msword" }));
    expect(screen.getByRole("alert").textContent).toMatch(/PDF, JPG or PNG/);
    const big = new File(["x"], "big.pdf", { type: "application/pdf" });
    Object.defineProperty(big, "size", { value: MAX_STUDENT_DOCUMENT_BYTES + 1 });
    chooseFile(big);
    expect(screen.getByRole("alert").textContent).toMatch(/limit is 10\.0 MB/);
    expect(sent).toHaveLength(0);
  });

  it("uploads one file to the existing endpoint with the session cookie and the item's category", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXHR);
    nextResponse = { status: 201, body: { ok: true, deduplicated: false, document: { ...uploaded[0], id: "u2", review_status: "pending_review" } } };
    const props = setup();
    fireEvent.click(screen.getAllByRole("button", { name: /Upload for this item/ })[0]!);
    chooseFile(new File(["%PDF-1.4"], "passport-synthetic.pdf", { type: "application/pdf" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Upload privately/ }));
    });
    await waitFor(() => expect(props.onUploaded).toHaveBeenCalledTimes(1));
    expect(sent).toEqual([
      { method: "POST", url: "/api/portal/documents/upload", withCredentials: true, category: "identity", filename: "passport-synthetic.pdf" },
    ]);
    expect(screen.getByRole("status").textContent).toMatch(/uploaded privately/);
  });

  it("reports an expired session and storage outages honestly", async () => {
    vi.stubGlobal("XMLHttpRequest", FakeXHR);
    nextResponse = { status: 401, body: { ok: false, error: "Unauthorized" } };
    const props = setup();
    chooseFile(new File(["%PDF-1.4"], "a.pdf", { type: "application/pdf" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Upload privately/ }));
    });
    await waitFor(() => expect(props.onSessionExpired).toHaveBeenCalled());
    expect(screen.getByRole("alert").textContent).toMatch(/session has expired/);

    nextResponse = { status: 503, body: { ok: false, error: "Document storage service is not configured." } };
    chooseFile(new File(["%PDF-1.4"], "b.pdf", { type: "application/pdf" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Upload privately/ }));
    });
    await waitFor(() => expect(screen.getByTestId("upload-unavailable")).toBeTruthy());
  });

  it("hides upload when storage is unavailable but keeps the link path working", async () => {
    const props = setup("unavailable");
    expect(screen.getByTestId("upload-unavailable")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Upload privately/ })).toBeNull();
    fireEvent.change(screen.getAllByLabelText("Cloud share link")[0]!, { target: { value: "https://example.test/share" } });
    await act(async () => {
      fireEvent.click(screen.getAllByRole("button", { name: "Save" })[0]!);
    });
    expect(props.onSubmitExternalLink).toHaveBeenCalledWith(DEFAULT_DOCUMENT_CHECKLIST[0]!.id, "https://example.test/share", "");
  });
});
