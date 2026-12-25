import { useState, type FormEvent, type RefObject } from "react";
import { profile } from "@/data/profile";
import "./contact.css";

const formId = process.env.NEXT_PUBLIC_FORMSPREE_ID?.trim() || profile.contactFormId;
const endpoint = formId ? "https://formspree.io/f/" + encodeURIComponent(formId) : undefined;
const emailLink = "mailto:" + profile.email;
type Status = "idle" | "sending" | "sent" | "error" | "draft";

export function ContactDialog({ dialogRef }: { dialogRef: RefObject<HTMLDialogElement> }) {
  const [status, setStatus] = useState<Status>("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending" || status === "sent") return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = String(fields.get("name")).trim();
    const email = String(fields.get("email")).trim();
    const message = String(fields.get("message")).trim();
    if (!message) {
      const input = form.elements.namedItem("message") as HTMLTextAreaElement;
      input.setCustomValidity("Please enter a message.");
      input.reportValidity();
      return;
    }

    if (!endpoint) {
      const body = [message, [name, email].filter(Boolean).join(" · ")].join("\n\n");
      window.location.href = emailLink + "?subject=Portfolio%20enquiry&body=" + encodeURIComponent(body);
      setStatus("draft");
      return;
    }

    setStatus("sending");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: fields,
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) {
        setStatus("error");
        return;
      }
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <dialog
      id="city-contact"
      ref={dialogRef}
      className="city-contact"
      aria-labelledby="contact-title"
      onClose={() => {
        if (status === "sent") setStatus("idle");
      }}
    >
      <div className="contact-heading">
        <h2 id="contact-title">Send me a message</h2>
        <button
          type="button"
          className="contact-close"
          aria-label="Close contact form"
          onClick={() => dialogRef.current?.close()}
        >
          ×
        </button>
      </div>
      {status === "sent" ? (
        <div className="contact-result" role="status">
          <p>Thanks for reaching out. Your message was sent.</p>
          <button type="button" className="city-primary" autoFocus onClick={() => dialogRef.current?.close()}>
            Back to the city
          </button>
        </div>
      ) : (
        <form action={endpoint} method="post" onSubmit={submit}>
          <fieldset disabled={status === "sending"} aria-busy={status === "sending"}>
            <label>
              Name <span>(optional)</span>
              <input name="name" autoComplete="name" maxLength={100} />
            </label>
            <label>
              Email
              <input name="email" type="email" autoComplete="email" required maxLength={254} />
            </label>
            <label>
              Message
              <textarea
                name="message"
                required
                rows={4}
                maxLength={2000}
                onChange={(event) => event.currentTarget.setCustomValidity("")}
              />
            </label>
            <button type="submit" className="city-primary">
              {status === "sending" ? "Sending…" : endpoint ? "Send message" : "Open email draft"}
            </button>
          </fieldset>
          {!endpoint && status !== "draft" && <p>This opens a draft in your email app.</p>}
          {status === "draft" && <p role="status">Send the draft from your email app to finish.</p>}
          {status === "error" && (
            <p role="alert">
              I couldn’t confirm delivery. Your message is still here. Try again or{" "}
              <a href={emailLink}>email me directly</a>.
            </p>
          )}
        </form>
      )}
    </dialog>
  );
}
