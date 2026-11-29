import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  Aperture,
  Instagram,
  Menu,
  X,
  Play,
  Pause,
  Plus,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Camera,
  Film,
  Focus,
  VolumeX,
} from "lucide-react";
import gsap from "gsap";
import "./style.css";
import {
  assetUrl,
  imageSrcSet,
  filterPortfolio,
  viewerItems,
} from "./portfolio.js";
const CameraScene = lazy(() => import("./CameraScene.jsx"));
const BASE = import.meta.env.BASE_URL;
const IG = "https://www.instagram.com/coopfilmsstuff/";
const categories = [
  { id: "all", name: "All work" },
  { id: "featured", name: "Featured" },
  { id: "sports", name: "Sports" },
  { id: "portraits", name: "Portraits & seniors" },
  { id: "events", name: "Concerts & events" },
  { id: "videography", name: "Films" },
  { id: "graphic-design", name: "Design" },
];
const disciplines = [
  {
    id: "sports",
    title: "IN THE MOMENT.",
    subtitle: "Sports photography",
    desc: "The anticipation. The intensity. The split second that says everything.",
    tag: "ON THE SIDELINES",
    icon: Focus,
  },
  {
    id: "portraits",
    title: "ALL YOU.",
    subtitle: "Portraits & seniors",
    desc: "Personality in every frame. Portraits that feel like you, wherever you’re headed next.",
    tag: "BEYOND THE POSE",
    icon: Camera,
  },
  {
    id: "events",
    title: "FEEL THE ROOM.",
    subtitle: "Concerts & events",
    desc: "From the front row to the quiet in-between. The atmosphere, captured.",
    tag: "AFTER THE LIGHTS GO DOWN",
    icon: Aperture,
  },
  {
    id: "graphic-design",
    title: "MAKE YOUR MARK.",
    subtitle: "Design & commitment graphics",
    desc: "Bold visuals for big announcements. A new chapter deserves its own identity.",
    tag: "BUILT TO STAND OUT",
    icon: Plus,
  },
];
const asset = (p) => assetUrl(p, BASE);
function useReducedMotion() {
  const [value, setValue] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setValue(m.matches);
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, []);
  return value;
}
function Brand() {
  return (
    <a className="brand" href="#home" aria-label="Coopfilmsstuff home">
      <Aperture size={28} strokeWidth={1.5} />
      <span>
        COOP<span className="brand-light">FILMS</span>STUFF
        <span className="brand-dot">.</span>
      </span>
    </a>
  );
}
function App() {
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [menu, setMenu] = useState(false);
  const [portfolio, setPortfolio] = useState({ items: [], updatedAt: null });
  const [loadState, setLoadState] = useState("loading");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [site, setSite] = useState({ instagram: IG });
  const main = useRef();
  useEffect(() => {
    const abort = new AbortController();
    fetch(`${BASE}data/portfolio.json`, { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => {
        if (!Array.isArray(data.items)) throw Error();
        setPortfolio(data);
        setLoadState("loaded");
      })
      .catch((e) => {
        if (e.name !== "AbortError") setLoadState("error");
      });
    fetch(`${BASE}data/site.json`, { signal: abort.signal })
      .then((r) => r.json())
      .then(setSite)
      .catch(() => {});
    return () => abort.abort();
  }, []);
  useEffect(() => {
    if (reduced || paused) return;
    const ctx = gsap.context(() => {
      gsap.from(".hero-copy > *", {
        y: 30,
        opacity: 0,
        duration: 1,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "all",
      });
    }, main);
    return () => ctx.revert();
  }, [reduced, paused]);
  useEffect(() => {
    if (reduced || paused) return;
    const animations = [];
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        animations.push(gsap.from(entry.target, {
          y: 24, opacity: 0, duration: 0.8, ease: "power2.out", clearProps: "all",
        }));
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    main.current.querySelectorAll(".section-heading,.discipline-row,.film-content,.about-copy")
      .forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.revert());
    };
  }, [reduced, paused]);
  useEffect(() => {
    if (!menu) return;
    const handler = (e) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [menu]);
  const works = filterPortfolio(portfolio.items, filter);
  const showCategory = (id) => {
    setFilter(id);
    document
      .querySelector("#work")
      .scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
  };
  return (
    <div ref={main} className={reduced || paused ? "motion-paused" : ""}>
      <a className="skip" href="#work">
        Skip to portfolio
      </a>
      <header>
        <Brand />
        <nav
          id="mobile-nav"
          className={menu ? "nav open" : "nav"}
          aria-label="Main navigation"
        >
          <a href="#work" onClick={() => setMenu(false)}>
            Selected work
          </a>
          <a href="#approach" onClick={() => setMenu(false)}>
            The approach
          </a>
          <a href="#about" onClick={() => setMenu(false)}>
            About
          </a>
          <a
            href={site.instagram || IG}
            target="_blank"
            rel="noreferrer"
            className="nav-instagram"
            aria-label="Instagram"
          >
            <Instagram size={18} />
          </a>
          <a
            href="#contact"
            className="button small"
            onClick={() => setMenu(false)}
          >
            Let’s create <span className="button-plus">+</span>
          </a>
        </nav>
        <button
          className="menu-toggle icon-button"
          aria-expanded={menu}
          aria-controls="mobile-nav"
          aria-label={menu ? "Close navigation" : "Open navigation"}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </header>
      <main>
        <section className="hero" id="home" aria-labelledby="hero-title">
          <div className="hero-grid" aria-hidden="true" />
          <div className="hero-cross cross-one" aria-hidden="true">
            +
          </div>
          <div className="hero-cross cross-two" aria-hidden="true">
            +
          </div>
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="red-dash" /> INDEPENDENT VISION. UNFILTERED
              ENERGY.
            </p>
            <h1 id="hero-title">
              MORE THAN
              <br />A <span className="outline">MOMENT.</span>
            </h1>
            <p className="hero-description">
              Photography. Films. Design.
              <br />
              For the moments you don’t want to let go.
            </p>
            <div className="hero-actions">
              <a href="#work" className="button">
                Explore the work <Plus size={18} />
              </a>
              <a href="#films" className="text-button">
                <span className="play-circle">
                  <Play size={13} fill="currentColor" />
                </span>{" "}
                See it in motion
              </a>
            </div>
          </div>
          <div className="camera-stage">
            <div className="camera-halo" />
            <Suspense
              fallback={
                <div className="camera-loading">
                  <Aperture size={90} strokeWidth={0.5} />
                </div>
              }
            >
              <CameraScene reducedMotion={reduced || paused} />
            </Suspense>
            <div className="camera-caption">
              <span>THE TOOL. THE VISION. THE FEELING.</span>
              <span>α7 IV — 3D STUDY</span>
            </div>
          </div>
          <div className="hero-bottom">
            <span className="scroll-prompt">
              <span className="scroll-line" /> SCROLL TO EXPLORE
            </span>
            <span className="hero-location">A DIFFERENT WAY OF SEEING.</span>
            <button
              className="motion-control"
              onClick={() => setPaused(!paused)}
              aria-pressed={paused}
              aria-label={paused ? "Resume animations" : "Pause animations"}
            >
              {paused ? <Play size={13} /> : <Pause size={13} />}
              <span>{paused ? "PLAY" : "PAUSE"} MOTION</span>
            </button>
          </div>
        </section>
        <div className="discipline-strip" aria-label="Creative disciplines">
          <span>PHOTOGRAPHY</span>
          <span className="asterisk">✳</span>
          <span>FILMMAKING</span>
          <span className="asterisk">✳</span>
          <span>CREATIVE DIRECTION</span>
          <span className="asterisk">✳</span>
          <span>DESIGN</span>
          <span className="asterisk">✳</span>
        </div>
        <section
          className="work section-pad"
          id="work"
          aria-labelledby="work-title"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">THE PORTFOLIO</p>
              <h2 id="work-title">
                SELECTED <span className="muted">WORK.</span>
              </h2>
            </div>
            <p>
              A collection of moments.
              <br />A point of view that’s my own.
            </p>
          </div>
          <div className="filters" aria-label="Filter portfolio">
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setFilter(c.id)}
                aria-pressed={filter === c.id}
                className={filter === c.id ? "active" : ""}
              >
                {c.name}
              </button>
            ))}
          </div>
          <div className="gallery" aria-live="polite">
            {works.length ? (
              works.map((item, index) => (
                <button
                  key={item.id}
                  className={`work-card ${index % 5 === 0 ? "wide" : ""}`}
                  onClick={() => setSelected(item)}
                  aria-label={`View ${item.title || item.alt || "photograph"}`}
                >
                  {!item.src ? (
                    <div className="film-card-art">
                      <Film size={48} />
                      <span>COOPFILMSSTUFF / IN MOTION</span>
                    </div>
                  ) : (
                    <img
                      src={asset(item.src)}
                      srcSet={imageSrcSet(item.srcSet, BASE)}
                      sizes="(max-width: 650px) 100vw, 50vw"
                      alt={item.alt || item.title}
                      width={item.width}
                      height={item.height}
                      loading="lazy"
                    />
                  )}
                  <span className="work-overlay">
                    <span>
                      <small>
                        {categories.find((c) => c.id === item.category)?.name}
                      </small>
                      <strong>{item.title}</strong>
                    </span>
                    <Plus />
                  </span>
                  {item.type === "video" && (
                    <span className="video-badge">
                      <Play />
                    </span>
                  )}
                </button>
              ))
            ) : (
              <div className="empty-portfolio">
                <div className="viewfinder" aria-hidden="true">
                  <Focus size={36} strokeWidth={1} />
                  <span>COOPFILMSSTUFF</span>
                </div>
                <div>
                  <p className="eyebrow">
                    {loadState === "loading"
                      ? "LOADING THE EDIT"
                      : filter === "all"
                        ? "THE EDIT IS COMING"
                        : "MORE TO COME"}
                  </p>
                  <h3>
                    {loadState === "error"
                      ? "A pause between frames."
                      : filter === "all"
                        ? "Every frame has a story."
                        : "A new perspective is coming."}
                  </h3>
                  <p>
                    {loadState === "error"
                      ? "The gallery couldn’t load. You can still find my work on Instagram."
                      : "The website collection is being prepared. Explore my latest work on Instagram in the meantime."}
                  </p>
                  <a
                    className="text-button"
                    href={site.instagram || IG}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Instagram size={17} /> View @coopfilmsstuff
                  </a>
                </div>
              </div>
            )}
          </div>
        </section>
        <section className="approach section-pad" id="approach">
          <div className="section-heading">
            <div>
              <p className="eyebrow">FROM THE SIDELINES TO THE SPOTLIGHT</p>
              <h2>
                DIFFERENT SCENES.
                <br />
                SAME <span className="outline">INTENTION.</span>
              </h2>
            </div>
            <p>
              Find the feeling.
              <br />
              Make it last.
            </p>
          </div>
          <div className="discipline-list">
            {disciplines.map(
              ({ id, title, subtitle, desc, tag, icon: Icon }) => (
                <button
                  className="discipline-row"
                  key={id}
                  onClick={() => showCategory(id)}
                >
                  <span className="discipline-icon">
                    <Icon strokeWidth={1} />
                  </span>
                  <span className="discipline-title">
                    <small>{subtitle}</small>
                    <strong>{title}</strong>
                  </span>
                  <span className="discipline-description">{desc}</span>
                  <span className="discipline-view">
                    <Plus size={24} />
                    <span className="sr-only">View {subtitle}</span>
                  </span>
                </button>
              ),
            )}
          </div>
        </section>
        <section className="film-section" id="films">
          <div className="film-grain" />
          <div className="film-corner top-left" />
          <div className="film-corner top-right" />
          <div className="film-top">
            <span>
              <span className="red-square" /> IN MOTION
            </span>
            <span>COOPFILMSSTUFF / FILMS</span>
          </div>
          <div className="film-content">
            <p className="eyebrow">VIDEOGRAPHY & CINEMATIC PRODUCTIONS</p>
            <h2>
              DON’T JUST SEE IT.
              <br />
              <span className="outline">FEEL IT.</span>
            </h2>
            <p>Stories with movement. Moments with meaning.</p>
            {portfolio.items.some((i) => i.type === "video") ? (
              <button
                className="button"
                onClick={() => {
                  setSelected(portfolio.items.find((i) => i.type === "video"));
                }}
              >
                <Play size={16} /> Watch a film
              </button>
            ) : (
              <a
                className="button"
                href={`${IG}reels/`}
                target="_blank"
                rel="noreferrer"
              >
                <Play size={16} /> Explore films on Instagram
              </a>
            )}
          </div>
          <div className="film-bottom">
            <span>SOUND. LIGHT. EMOTION.</span>
            <Film size={20} />
            <span>EVERY FRAME, INTENTIONAL.</span>
          </div>
        </section>
        <section className="about section-pad" id="about">
          <div className="about-visual" aria-hidden="true">
            <div className="about-lens">
              <div />
              <span>CF.</span>
            </div>
            <span className="about-visual-label">
              BEHIND THE LENS / COOPFILMSSTUFF
            </span>
          </div>
          <div className="about-copy">
            <p className="eyebrow">THE PERSON BEHIND THE PERSPECTIVE</p>
            <h2>
              ALWAYS LOOKING.
              <br />
              ALWAYS <span className="muted">CREATING.</span>
            </h2>
            <p>
              {site.about ||
                "Coopfilmsstuff is my space for photography, filmmaking, and design. I’m drawn to the energy of sports, the character in a portrait, and the moments that deserve more than a passing glance."}
            </p>
            <p>
              Have a moment, a story, or an idea in mind?
              <br />
              Let’s make something worth coming back to.
            </p>
            <a
              href={site.instagram || IG}
              className="text-button"
              target="_blank"
              rel="noreferrer"
            >
              <Instagram size={18} /> Get to know @coopfilmsstuff
            </a>
          </div>
        </section>
        <Contact site={site} />
      </main>
      <footer>
        <Brand />
        <span>© {new Date().getFullYear()} Coopfilmsstuff</span>
        <div>
          <a href={site.instagram || IG} target="_blank" rel="noreferrer">
            Instagram
          </a>
          {site.socials?.map((s) => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer">
              {s.name}
            </a>
          ))}
          <a href="#home">Back to top</a>
        </div>
      </footer>
      {selected && (
        <Lightbox
          items={viewerItems(works, portfolio.items, selected)}
          selected={selected}
          onSelect={setSelected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
function Contact({ site }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [brief, setBrief] = useState("");
  const form = useRef();
  async function prepare(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    const text = `Hi Coopfilmsstuff!\n\nName: ${data.name}\nEmail: ${data.email}\nProject: ${data.project}\nDate: ${data.date || "Flexible"}\n\n${data.message}`;
    setBrief(text);
    if (site.email) {
      window.location.href = `mailto:${site.email}?subject=${encodeURIComponent("Project inquiry — " + data.project)}&body=${encodeURIComponent(text)}`;
      setStatus(
        "Your email app is opening with your project brief. Send it there to finish your inquiry.",
      );
    } else {
      try {
        await navigator.clipboard.writeText(text);
        setStatus(
          "Brief copied. Open Instagram and paste it into a message to @coopfilmsstuff.",
        );
      } catch {
        setStatus(
          "Your brief is ready below. Copy it and send it to @coopfilmsstuff on Instagram.",
        );
      }
    }
  }
  return (
    <section className="contact section-pad" id="contact">
      <div>
        <p className="eyebrow">YOUR NEXT IDEA STARTS HERE</p>
        <h2>
          LET’S MAKE
          <br />
          <span>SOMETHING MATTER.</span>
        </h2>
      </div>
      <div className="contact-bottom">
        <div>
          <p>
            Game day. Graduation. The big stage.
            <br />
            Whatever’s next, let’s capture it.
          </p>
          {site.email && (
            <a className="contact-email" href={`mailto:${site.email}`}>
              {site.email}
            </a>
          )}
        </div>
        <button
          className="button light"
          onClick={() => {
            setOpen(!open);
            setTimeout(
              () =>
                form.current?.scrollIntoView({
                  behavior: matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "instant"
                    : "smooth",
                  block: "center",
                }),
              50,
            );
          }}
          aria-expanded={open}
          aria-controls="booking-form"
        >
          Start a project <Plus size={20} />
        </button>
      </div>
      {open && (
        <form
          ref={form}
          id="booking-form"
          className="booking-form"
          onSubmit={prepare}
        >
          <div className="form-intro">
            <h3>Tell me what you have in mind.</h3>
            <p>
              {site.email
                ? "Prepare an inquiry to send with your email app."
                : "Build your brief here, then send it to me on Instagram."}
            </p>
          </div>
          <label>
            Your name
            <input
              name="name"
              required
              maxLength={100}
              autoComplete="name"
              placeholder="First and last name"
            />
          </label>
          <label>
            Email address
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
            />
          </label>
          <label>
            What are we creating?
            <select name="project">
              <option>Sports photography</option>
              <option>Portraits & senior photography</option>
              <option>Concert & event coverage</option>
              <option>Videography & production</option>
              <option>Design & commitment graphics</option>
              <option>Something else</option>
            </select>
          </label>
          <label>
            Ideal date
            <input name="date" type="date" />
          </label>
          <label className="full">
            The idea
            <textarea
              name="message"
              required
              minLength={10}
              maxLength={3000}
              rows={4}
              placeholder="Tell me about the project, location, and what you’re imagining."
            />
          </label>
          <div className="full form-actions">
            <button type="submit" className="button light">
              <Copy size={16} />
              {site.email ? "Prepare email" : "Copy project brief"}
            </button>
            <span>Your details stay in your browser until you send them.</span>
          </div>
          {status && (
            <div className="full form-result" role="status">
              <p>
                <Check size={18} />
                {status}
              </p>
              <textarea
                aria-label="Your prepared project brief"
                readOnly
                value={brief}
                rows={6}
              />
              <a
                className="button light"
                href={site.instagram || IG}
                target="_blank"
                rel="noreferrer"
              >
                <Instagram size={18} /> Open Instagram
              </a>
            </div>
          )}
        </form>
      )}
    </section>
  );
}
function Lightbox({ items, selected, onSelect, onClose }) {
  const dialog = useRef();
  const position = items.findIndex((i) => i.id === selected.id);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
      previous?.focus();
    };
  }, []);
  const move = (step) =>
    onSelect(items[(position + step + items.length) % items.length]);
  return (
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label={selected.title || "Portfolio viewer"}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.target.closest("video,input,textarea,select")) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          move(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <button
        className="icon-button lightbox-close"
        onClick={onClose}
        aria-label="Close viewer"
      >
        <X />
      </button>
      <div className="lightbox-media">
        {selected.type === "video" ? (
          selected.videoSrc ? (
            <video
              key={selected.id}
              controls
              autoPlay
              playsInline
              poster={asset(selected.src)}
              src={asset(selected.videoSrc)}
            />
          ) : (
            <div className="external-video">
              {selected.src ? (
                <img src={asset(selected.src)} alt={selected.alt} />
              ) : (
                <div className="film-card-art">
                  <Film size={64} />
                </div>
              )}
              <a
                className="button"
                href={selected.permalink}
                target="_blank"
                rel="noreferrer"
              >
                Watch on Instagram
              </a>
            </div>
          )
        ) : (
          <img key={selected.id} src={asset(selected.src)} alt={selected.alt} />
        )}
      </div>
      <div className="lightbox-caption">
        <div>
          <small>
            {categories.find((c) => c.id === selected.category)?.name}
          </small>
          <h3>{selected.title}</h3>
          {selected.permalink && (
            <a href={selected.permalink} target="_blank" rel="noreferrer">
              View original on Instagram
            </a>
          )}
        </div>
        {items.length > 1 && (
          <div className="lightbox-controls">
            <button
              className="icon-button"
              onClick={() => move(-1)}
              aria-label="Previous photograph"
            >
              <ChevronLeft />
            </button>
            <span>
              {position + 1} / {items.length}
            </span>
            <button
              className="icon-button"
              onClick={() => move(1)}
              aria-label="Next photograph"
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
createRoot(document.getElementById("root")).render(<App />);
