export default function LandingPage({ onOpenAuth }) {
  const highlights = [
    {
      title: 'Pune Tech Summit 2026',
      category: 'Conference',
      venue: 'JW Marriott Convention, Pune',
      price: '₹499',
      img: '/art/conference.svg',
    },
    {
      title: 'Live Music Festival',
      category: 'Concert',
      venue: 'Mahalaxmi Lawns, Mumbai',
      price: '₹799',
      img: '/art/concert.svg',
    },
    {
      title: 'Startup Connect India',
      category: 'Conference',
      venue: 'The Mills Courtyard, Pune',
      price: '₹999',
      img: '/art/workshop.svg',
    },
  ];

  return (
    <div className="flex flex-col">
      {/* Announcement Bar */}
      <div className="bg-vibrant-lime text-on-vibrant-lime">
        <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-gutter-sm flex items-center justify-center gap-gutter-xs text-center">
          <span className="font-label text-label-sm">
            Your next unforgettable experience is just one booking away.
          </span>
          <span className="material-symbols-outlined text-label-md" aria-hidden="true">
            arrow_forward
          </span>
        </div>
      </div>

      {/* Editorial Hero */}
      <section className="max-w-7xl mx-auto w-full px-gutter-md sm:px-gutter-lg py-section-sm sm:py-section-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <span className="inline-flex items-center gap-gutter-xs self-start rounded-full bg-soft-mint border border-subtle-green-grey px-gutter-md py-gutter-xs font-label text-label-sm text-deep-forest-green">
              <span className="w-2 h-2 rounded-full bg-deep-forest-green" />
              Curated Live Experiences
            </span>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-primary-text">
              Discover Events. Book Tickets. Create Memories.
            </h1>

            <p className="font-body text-body-lg text-secondary-text max-w-xl">
              Explore concerts, tech summits, theatre nights, and sporting fixtures with live seat
              availability, instant digital passes, and seamless self-service cancellation.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-gutter-sm rounded-full bg-deep-forest-green text-on-deep-forest-green px-gutter-xl py-gutter-md font-label text-label-lg hover:bg-dark-green transition-colors"
              >
                <span>Sign In to Explore Events</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="inline-flex items-center gap-gutter-sm rounded-full border border-subtle-green-grey bg-pure-white text-primary-text px-gutter-xl py-gutter-md font-label text-label-lg hover:bg-soft-mint transition-colors"
              >
                Create Free Account
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-xl overflow-hidden border border-subtle-green-grey shadow-lg bg-pure-white">
              <img
                src="/art/hero.svg"
                alt="Evently digital pass and live stage illustration"
                className="w-full h-[380px] object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 bg-pure-white/95 backdrop-blur rounded-xl p-gutter-md border border-subtle-green-grey flex items-center justify-between gap-gutter-md">
                <div>
                  <span className="font-label text-label-sm text-deep-forest-green">
                    Instant JWT Ticketing
                  </span>
                  <p className="font-headline text-title-md text-primary-text">
                    Real-time seat tracking & atomic booking
                  </p>
                </div>
                <span className="px-gutter-md py-gutter-xs rounded-full bg-vibrant-lime text-on-vibrant-lime font-label text-label-sm shrink-0">
                  Live
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Showcase Preview */}
      <section className="max-w-7xl mx-auto w-full px-gutter-md sm:px-gutter-lg pb-section-md">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md pb-gutter-lg">
          <div>
            <h2 className="font-headline text-headline-md text-primary-text">
              Featured Experiences on Evently
            </h2>
            <p className="font-body text-body-md text-secondary-text">
              Sign in with one click using our demo accounts or register your own to book tickets.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {highlights.map((item) => (
            <article
              key={item.title}
              className="bg-pure-white border border-subtle-green-grey rounded-xl overflow-hidden flex flex-col"
            >
              <img src={item.img} alt={item.title} className="h-44 w-full object-cover" />
              <div className="p-gutter-lg flex flex-col gap-gutter-xs flex-1 justify-between">
                <div>
                  <span className="font-label text-label-sm text-deep-forest-green">
                    {item.category}
                  </span>
                  <h3 className="font-headline text-headline-sm text-primary-text">{item.title}</h3>
                  <p className="font-body text-body-sm text-secondary-text">{item.venue}</p>
                </div>
                <div className="pt-gutter-md mt-gutter-sm border-t border-subtle-green-grey flex items-center justify-between">
                  <span className="font-title text-title-md text-primary-text tabular-nums">
                    From {item.price}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="rounded-full bg-soft-mint border border-subtle-green-grey px-gutter-md py-gutter-xs font-label text-label-md text-deep-forest-green hover:bg-vibrant-lime/40"
                  >
                    Sign In to Book
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
