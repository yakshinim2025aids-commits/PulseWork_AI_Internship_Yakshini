import { useEffect, useRef, useState } from "react";
import socket from "../socket/socket.js";
import { getChatContacts, getDirectMessages } from "../services/api.js";

const initialsFor = (name) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const formatTime = (date) =>
  new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));

export default function ChatPage({ currentUser }) {
  const [contacts, setContacts] = useState([]);
  const [selectedContactId, setSelectedContactId] = useState("");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(socket.connected);
  const [contactSearch, setContactSearch] = useState("");
  const [incomingNotice, setIncomingNotice] = useState(null);
  const messagesEndRef = useRef(null);
  const selectedContact = contacts.find(
    (contact) => contact.id === selectedContactId
  );
  const visibleContacts = contacts.filter((contact) =>
    contact.name.toLowerCase().includes(contactSearch.toLowerCase())
  );

  useEffect(() => {
    let active = true;

    getChatContacts()
      .then((result) => {
        if (!active) return;
        setContacts(result);
        setSelectedContactId(result[0]?.id || "");
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingContacts(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedContactId) {
      setMessages([]);
      return undefined;
    }

    let active = true;
    setMessages([]);
    setLoadingMessages(true);
    setError("");

    getDirectMessages(selectedContactId)
      .then((result) => {
        if (active) {
          setMessages((current) => {
            const byId = new Map(current.map((message) => [message.id, message]));
            result.forEach((message) => byId.set(message.id, message));
            return [...byId.values()].sort(
              (first, second) =>
                new Date(first.createdAt) - new Date(second.createdAt)
            );
          });
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });

    return () => {
      active = false;
    };
  }, [selectedContactId]);

  useEffect(() => {
    const handleMessage = (message) => {
      const contactId =
        message.senderId === currentUser.id
          ? message.recipientId
          : message.senderId;
      const incoming =
        message.recipientId === currentUser.id &&
        message.senderId !== currentUser.id;

      setContacts((current) =>
        current
          .map((contact) =>
            contact.id === contactId
              ? {
                  ...contact,
                  lastMessage: message.content,
                  lastMessageAt: message.createdAt,
                }
              : contact
          )
          .sort((first, second) => {
            const firstTime = first.lastMessageAt
              ? new Date(first.lastMessageAt).getTime()
              : 0;
            const secondTime = second.lastMessageAt
              ? new Date(second.lastMessageAt).getTime()
              : 0;

            return secondTime - firstTime || first.name.localeCompare(second.name);
          })
      );

      if (incoming && message.senderId !== selectedContactId) {
        setIncomingNotice({ contactId: message.senderId });
      }

      const belongsToConversation =
        (message.senderId === currentUser.id &&
          message.recipientId === selectedContactId) ||
        (message.senderId === selectedContactId &&
          message.recipientId === currentUser.id);

      if (!belongsToConversation) return;

      setMessages((current) =>
        current.some((item) => item.id === message.id)
          ? current
          : [...current, message]
      );
    };
    const handleConnect = () => setConnected(true);
    const handleDisconnect = () => setConnected(false);
    const handleConnectionError = (connectionError) => {
      setConnected(false);
      setError(connectionError.message || "Unable to connect to chat.");
    };

    socket.on("direct_message:new", handleMessage);
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectionError);
    setConnected(socket.connected);

    return () => {
      socket.off("direct_message:new", handleMessage);
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectionError);
    };
  }, [currentUser.id, selectedContactId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = (event) => {
    event.preventDefault();
    const content = draft.trim();

    if (!content || !selectedContactId || sending || !socket.connected) return;

    setSending(true);
    setError("");
    socket.timeout(10000).emit(
      "direct_message:send",
      { recipientId: selectedContactId, content },
      (timeoutError, response) => {
        setSending(false);

        if (timeoutError) {
          setError("Chat did not respond. Check your connection and try again.");
          return;
        }

        if (response?.error) {
          setError(response.error);
          return;
        }

        setDraft("");
      }
    );
  };

  return (
    <section className="chat-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1>Messages</h1>
          <p className="page-subtitle">Have a private conversation with a teammate.</p>
        </div>
        <span className={`chat-live ${connected ? "is-connected" : ""}`}>
          <span aria-hidden="true" />
          {connected ? "Live" : "Reconnecting"}
        </span>
      </header>

      {error && (
        <p className="chat-error" role="alert">
          {error}
        </p>
      )}

      {incomingNotice && (
        <button
          className="chat-incoming-notice"
          type="button"
          onClick={() => {
            setSelectedContactId(incomingNotice.contactId);
            setIncomingNotice(null);
          }}
        >
          New message from{" "}
          <strong>
            {contacts.find(
              (contact) => contact.id === incomingNotice.contactId
            )?.name || "a teammate"}
          </strong>
          . View conversation
        </button>
      )}

      <div className="chat-layout">
        <aside className="chat-contacts" aria-label="Teammates">
          <div className="chat-contacts-heading">
            <h2>Teammates</h2>
            <span>{contacts.length}</span>
          </div>
          <label className="chat-contact-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={contactSearch}
              onChange={(event) => setContactSearch(event.target.value)}
              placeholder="Find a teammate"
              aria-label="Find a teammate"
            />
          </label>

          {loadingContacts ? (
            <p className="chat-list-status">Loading teammates…</p>
          ) : visibleContacts.length ? (
            <div className="chat-contact-list">
              {visibleContacts.map((contact) => (
                <button
                  className={`chat-contact ${
                    selectedContactId === contact.id ? "selected" : ""
                  }`}
                  key={contact.id}
                  type="button"
                  aria-pressed={selectedContactId === contact.id}
                  onClick={() => {
                    setSelectedContactId(contact.id);
                    setIncomingNotice((notice) =>
                      notice?.contactId === contact.id ? null : notice
                    );
                  }}
                >
                  <span className="chat-avatar">{initialsFor(contact.name)}</span>
                  <span className="chat-contact-copy">
                    <strong>{contact.name}</strong>
                    <small>{contact.lastMessage || contact.role}</small>
                  </span>
                  {incomingNotice?.contactId === contact.id && (
                    <span className="chat-unread-dot" aria-label="New message" />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <p className="chat-list-status">
              {contacts.length
                ? "No teammates match your search."
                : "No other teammates have joined yet."}
            </p>
          )}
        </aside>

        <section className="chat-conversation" aria-label="Direct conversation">
          {selectedContact ? (
            <>
              <header className="chat-conversation-heading">
                <span className="chat-avatar">{initialsFor(selectedContact.name)}</span>
                <div>
                  <h2>{selectedContact.name}</h2>
                  <span>Direct conversation</span>
                </div>
              </header>

              <div className="chat-messages" aria-live="polite">
                {loadingMessages ? (
                  <p className="chat-list-status">Loading conversation…</p>
                ) : messages.length ? (
                  messages.map((message) => {
                    const ownMessage = message.senderId === currentUser.id;
                    return (
                      <article
                        key={message.id}
                        className={`chat-message ${ownMessage ? "own" : ""}`}
                      >
                        <div className="chat-bubble">
                          <strong>{ownMessage ? "You" : selectedContact.name}</strong>
                          <p>{message.content}</p>
                          <time dateTime={message.createdAt}>
                            {formatTime(message.createdAt)}
                          </time>
                        </div>
                      </article>
                    );
                  })
                ) : (
                  <p className="chat-empty-conversation">
                    Start a private conversation with {selectedContact.name}.
                  </p>
                )}
                <div ref={messagesEndRef} />
              </div>

              <form className="chat-composer" onSubmit={sendMessage}>
                <label className="chat-composer-input">
                  <span className="visually-hidden">Your message</span>
                  <textarea
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        event.currentTarget.form.requestSubmit();
                      }
                    }}
                    maxLength={1000}
                    placeholder="Type your message..."
                    aria-label="Type your message"
                    disabled={!connected}
                  />
                  <small>{draft.length}/1000 characters</small>
                </label>
                <button
                  className="btn btn-primary chat-send"
                  type="submit"
                  disabled={!draft.trim() || sending || !connected}
                >
                  {sending ? "Sending…" : "Send"}
                </button>
              </form>
            </>
          ) : (
            <div className="chat-no-selection">
              <span className="chat-empty-icon" aria-hidden="true">✉</span>
              <h2>{loadingContacts ? "Loading teammates" : "No teammate selected"}</h2>
              <p>
                {loadingContacts
                  ? "Your conversations will appear here."
                  : "Ask a teammate to create an account to start a direct chat."}
              </p>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
