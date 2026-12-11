export default function LandingPage({ onOpenAuth }) {
  const categories = [
    { icon: 'music_note', title: 'Music & Concerts', desc: 'Live acoustic evenings, indie tours, and open-air festivals.' },
    { icon: 'terminal', title: 'Technology & Innovation', desc: 'Developer summits, product launches, and engineering talks.' },
    { icon: 'handshake', title: 'Business & Networking', desc: 'Founder mixers, leadership forums, and industry roundtables.' },
    { icon: 'sports_soccer', title: 'Sports & Fitness', desc: 'Stadium matches, marathons, and athletic showcases.' },
    { icon: 'school', title: 'Education & Workshops', desc: 'Hands-on design studios, labs, and masterclasses.' },
    { icon: 'palette', title: 'Arts & Culture', desc: 'Stage theatre, gallery nights, and performing arts.' },
    { icon: 'celebration', title: 'Food & Festivals', desc: 'Culinary pop-ups and cultural weekend fairs.' },
    { icon: 'groups', title: 'Community Events', desc: 'Local meetups, charity runs, and civic gatherings.' },
  ];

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

  const steps = [
    {
      num: '01',
      icon: 'travel_explore',
      title: 'Discover Curated Events',
      desc: 'Filter upcoming concerts, tech summits, sports, and workshops by city, date, or price range.',
    },
    {
      num: '02',
      icon: 'verified_user',
      title: 'Reserve & Pay Securely',
      desc: 'Lock your seats atomically and pay via Razorpay Checkout or instant direct booking.',
    },
    {
      num: '03',
      icon: 'qr_code_2',
      title: 'Arrive with Your Digital Pass',
      desc: 'Access your QR booking pass anytime in My Bookings or cancel cleanly before the event begins.',
    },
  ];

  const testimonials = [
    {
      initial: 'A',
      name: 'Ananya Deshmukh',
      role: 'Product Designer, Pune',
      quote: 'Booking seats for Pune Tech Summit took under a minute, and my digital pass was ready right away.',
    },
    {
      initial: 'R',
      name: 'Rohan Kulkarni',
      role: 'Event Organizer, Mumbai',
      quote: 'Managing seat inventory, categories, and gate check-ins from one console keeps event day effortless.',
    },
    {
      initial: 'M',
      name: 'Meera Nair',
      role: 'Music Enthusiast, Bengaluru',
      quote: 'Live seat counts and instant self-service cancellation give complete peace of mind when plans shift.',
    },
  ];

  return (
    <div className="flex flex-col overflow-x-clip">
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

          <div className="lg:col-span-6 relative">
            <svg
              viewBox="0 0 80 100"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none select-none absolute -top-4 -right-2 w-[52px] h-[66px] sm:-top-5 sm:-right-4 sm:w-[64px] sm:h-[82px] lg:-top-6 lg:-right-5 lg:w-[78px] lg:h-[98px] z-0"
            >
              <path
                d="M74 4C36 6 10 34 6 72C5 84 12 95 24 96C58 98 78 66 78 24C78 14 77 8 74 4Z"
                fill="#C9F5D8"
              />
            </svg>
            <svg
              viewBox="0 0 80 80"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none select-none hidden sm:block absolute -bottom-4 -left-4 w-[54px] h-[54px] lg:w-[66px] lg:h-[66px] z-0"
            >
              <path
                d="M6 74C8 36 32 10 64 8C72 8 76 13 76 22C74 54 50 76 16 76C10 76 7 75 6 74Z"
                fill="#B9F75B"
              />
            </svg>
            <div className="relative z-10 rounded-xl overflow-hidden border border-subtle-green-grey shadow-lg bg-pure-white">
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
                    Real-time seat tracking &amp; atomic booking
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

      {/* 8-Card Category Discovery Grid */}
      <section className="max-w-7xl mx-auto w-full px-gutter-md sm:px-gutter-lg pb-section-sm relative">
        <div className="pb-gutter-lg">
          <h2 className="font-headline text-headline-md text-primary-text">
            Find your kind of experience.
          </h2>
          <p className="font-body text-body-md text-secondary-text">
            Browse curated categories across concerts, technology, sports, workshops, and arts.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md relative z-10">
          {categories.map((cat) => (
            <button
              key={cat.title}
              type="button"
              onClick={() => onOpenAuth('login')}
              className="text-left bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg hover:border-deep-forest-green hover:bg-soft-mint/50 transition-colors flex flex-col gap-gutter-sm"
            >
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-soft-mint text-deep-forest-green border border-subtle-green-grey">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {cat.icon}
                </span>
              </span>
              <h3 className="font-title text-title-md text-primary-text">{cat.title}</h3>
              <p className="font-body text-body-sm text-secondary-text">{cat.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Curated Showcase Preview */}
      <section className="max-w-7xl mx-auto w-full px-gutter-md sm:px-gutter-lg pb-section-sm">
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

      {/* How Evently Works */}
      <section className="max-w-7xl mx-auto w-full px-gutter-md sm:px-gutter-lg pb-section-sm">
        <div className="bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg sm:p-gutter-xl relative overflow-hidden">
          <svg
            viewBox="0 0 110 110"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none select-none hidden sm:block absolute -top-6 -right-6 w-[96px] h-[96px] z-0"
          >
            <path
              d="M104 8C54 12 18 46 12 96C11 102 15 106 24 106C72 104 104 68 106 20C106 13 105 9 104 8Z"
              fill="#F2FFF8"
            />
          </svg>
          <div className="relative z-10 flex flex-col gap-gutter-lg">
            <div className="max-w-xl">
              <span className="font-label text-label-sm text-deep-forest-green uppercase tracking-wider">
                Seamless Ticketing Flow
              </span>
              <h2 className="font-headline text-headline-md text-primary-text mt-1">
                From discovery to venue entry in three steps.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              {steps.map((step) => (
                <div
                  key={step.num}
                  className="bg-warm-ivory border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-deep-forest-green text-on-deep-forest-green">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        {step.icon}
                      </span>
                    </span>
                    <span className="font-headline text-headline-sm text-deep-forest-green tabular-nums">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="font-title text-title-md text-primary-text">{step.title}</h3>
                  <p className="font-body text-body-sm text-secondary-text">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Deep Forest Green CTA Banner with Subtle Organic Accents */}
      <section className="max-w-7xl mx-auto w-full px-gutter-md sm:px-gutter-lg pb-section-sm">
        <div className="relative rounded-xl bg-deep-forest-green text-on-deep-forest-green p-gutter-lg sm:p-gutter-xl overflow-hidden">
          <svg
            viewBox="0 0 120 120"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none select-none hidden sm:block absolute -bottom-6 -right-4 w-[108px] h-[108px] z-0"
          >
            <path
              d="M112 8C56 12 16 48 10 104C9 112 15 116 24 116C76 114 112 74 114 22C114 14 113 10 112 8Z"
              fill="#123F32"
            />
          </svg>
          <svg
            viewBox="0 0 80 80"
            fill="none"
            aria-hidden="true"
            className="pointer-events-none select-none hidden md:block absolute -top-5 left-12 w-[64px] h-[64px] z-0"
          >
            <path
              d="M6 74C10 38 34 12 68 8C73 8 76 12 76 18C74 52 48 74 14 76C9 76 7 75 6 74Z"
              fill="#45A77A"
            />
          </svg>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
            <div className="lg:col-span-8 flex flex-col gap-gutter-sm">
              <span className="self-start px-gutter-md py-1 rounded-full bg-vibrant-lime text-on-vibrant-lime font-label text-label-sm">
                Built for Attendees &amp; Organizers
              </span>
              <h2 className="font-display text-headline-lg-mobile md:text-headline-md text-pure-white">
                Host memorable events with live seat control &amp; gate QR verification.
              </h2>
              <p className="font-body text-body-md text-soft-mint max-w-2xl">
                Every booking locks seats atomically, records an immutable price snapshot, and issues a
                verifiable digital pass ready for instant gate check-in.
              </p>
            </div>
            <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="rounded-full bg-vibrant-lime text-on-vibrant-lime px-gutter-xl py-gutter-sm font-label text-label-lg hover:opacity-95 transition-opacity"
              >
                Get Started Free
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="rounded-full border border-soft-mint/40 bg-dark-green text-pure-white px-gutter-xl py-gutter-sm font-label text-label-lg hover:bg-pure-white/10 transition-colors"
              >
                Demo Portal
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Attendee Voices / Testimonials */}
      <section className="max-w-7xl mx-auto w-full px-gutter-md sm:px-gutter-lg pb-section-md">
        <div className="pb-gutter-lg">
          <h2 className="font-headline text-headline-md text-primary-text">
            Trusted by attendees and organizers.
          </h2>
          <p className="font-body text-body-md text-secondary-text">
            Real feedback from communities hosting and attending live experiences on Evently.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          {testimonials.map((item) => (
            <blockquote
              key={item.name}
              className="bg-pure-white border border-subtle-green-grey rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-md"
            >
              <p className="font-body text-body-md text-primary-text leading-relaxed">
                &ldquo;{item.quote}&rdquo;
              </p>
              <footer className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-subtle-green-grey">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-soft-mint border border-subtle-green-grey font-label text-label-lg text-deep-forest-green shrink-0">
                  {item.initial}
                </span>
                <div>
                  <p className="font-label text-label-md text-primary-text">{item.name}</p>
                  <p className="font-body text-body-sm text-secondary-text">{item.role}</p>
                </div>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </div>
  );
}
