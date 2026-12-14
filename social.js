import { getDatabase, onValue, ref, set, update } from "firebase/database";

const invite = /^#live=([\w-]{1,128})\/([a-f0-9-]{36})$/;
export function liveShelf(uid, read, refresh, receiveHouse) {
  const db = getDatabase(),
    path = "connections/" + uid,
    settings = ref(db, path);
  let prefs,
    ready = false,
    last = "",
    closed = false,
    error = "",
    watchers = [],
    published = false;
  function publish() {
    if (!ready || !prefs?.token || closed) return;
    const { token, name } = prefs;
    const payload = JSON.stringify([
      name,
      read().map(({ title, author, isbn, status, current, total }) => ({
        title,
        author,
        isbn,
        status,
        current,
        total,
      })),
    ]);
    const key = token + payload;
    if (last === key) return;
    last = key;
    published = false;
    set(ref(db, "live/" + uid + "/" + token), payload)
      .then(() => {
        if (!closed && last === key) {
          published = true;
          error = "";
          refresh();
        }
      })
      .catch(() => {
        if (!closed && last === key) {
          last = "";
          fail();
        }
      });
  }
  function fail() {
    error = "Live shelf unavailable. Check your connection and try again.";
    if (!closed) refresh();
  }
  const stop = onValue(
    settings,
    (s) => {
      prefs = s.val() || {};
      receiveHouse?.(prefs.house);
      if (!prefs.token) {
        published = false;
        last = "";
      }
      publish();
      refresh();
    },
    fail,
  );
  function leave() {
    watchers.splice(0).forEach((off) => off());
  }
  function render(el, show) {
    leave();
    const add = (parent, tag, text, action) => {
      const node = document.createElement(tag);
      node.textContent = text;
      parent.append(node);
      if (action)
        node.onclick = () =>
          Promise.resolve()
            .then(() => action(node))
            .catch(fail);
      return node;
    };
    if (error) add(el, "p", error);
    if (!prefs) {
      add(el, "p", "Connecting to live shelves…");
      return;
    }
    add(
      el,
      "p",
      "Anyone signed in with your link can see all current and future titles, authors, ISBNs, statuses and page progress until you stop sharing.",
    );
    if (!prefs.token) {
      const alias = add(el, "input", "");
      alias.placeholder = "Your shelf nickname";
      alias.maxLength = 40;
      add(el, "button", "Create live link", () =>
        alias.value.trim()
          ? update(settings, {
              name: alias.value.trim(),
              token: crypto.randomUUID(),
            })
          : alias.focus(),
      );
    } else {
      if (published) {
        const link =
          "https://gutentag-cloud.github.io/leafpair/#live=" +
          uid +
          "/" +
          prefs.token;
        add(el, "button", "Copy live link", async (btn) => {
          try {
            await navigator.clipboard.writeText(link);
            btn.textContent = "Copied ✓";
          } catch {
            prompt("Copy link", link);
          }
        });
      } else add(el, "span", "Waiting for sync…");
      add(el, "button", "Stop sharing", () =>
        update(ref(db), {
          [path + "/token"]: null,
          ["live/" + uid + "/" + prefs.token]: null,
        }),
      );
    }
    const match = location.hash.match(invite);
    const follows = { ...prefs.following };
    if (match) {
      if (match[1] === uid) add(el, "p", "This is your own link.");
      else follows[match[1]] = match[2];
      add(el, "button", "Dismiss invite", () => {
        history.replaceState(null, "", location.pathname);
        refresh();
      });
    }
    for (const [id, key] of Object.entries(follows)) {
      if (!invite.test("#live=" + id + "/" + key)) continue;
      const box = add(el, "div", ""),
        header = add(box, "h3", "Opening shelf…");
      const followed = prefs.following?.[id] === key;
      const button = add(
        box,
        "button",
        followed ? "Unfollow" : "Follow",
        () => {
          if (match?.[1] === id)
            history.replaceState(null, "", location.pathname);
          return set(ref(db, path + "/following/" + id), followed ? null : key);
        },
      );
      button.hidden = !followed;
      const list = add(box, "div", "");
      list.className = "liveList";
      function gone() {
        header.textContent = "Shelf unavailable or link expired";
        list.replaceChildren();
        button.hidden = !followed;
      }
      watchers.push(
        onValue(
          ref(db, "live/" + id + "/" + key),
          (s) => {
            try {
              const [alias, books] = JSON.parse(s.val());
              if (!Array.isArray(books)) throw Error();
              header.textContent =
                String(alias) + " · " + books.length + " books";
              button.hidden = false;
              list.replaceChildren();
              for (const b of books) {
                const book = {
                  title: String(b.title),
                  author: String(b.author || ""),
                  isbn: String(b.isbn || ""),
                };
                const row = add(list, "button", book.title, () => show(book));
                add(
                  row,
                  "span",
                  [
                    book.author,
                    String(b.status || ""),
                    +b.total > 0
                      ? (+b.current || 0) + "/" + Number(b.total)
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" · "),
                );
              }
            } catch {
              gone();
            }
          },
          gone,
        ),
      );
    }
  }
  return {
    render,
    saveHouse: value => set(ref(db,path+"/house"),value),
    leave,
    sync(ok) {
      ready = ok;
      publish();
    },
    stop() {
      closed = true;
      leave();
      stop();
    },
  };
}
