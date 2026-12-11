export default function LandingPage({ onOpenAuth }) {
  const highlights = [
    {
      title: 'Pune Tech Summit 2026',
      category: 'Conference',
      venue: 'JW Marriott Convention, Pune',
      price: '₹499',
      img: 'https://lh3.googleusercontent.com/aida/ALJJyrAFPMOX04JKpK_eUGIF7jHtZJA3sX54obDbRxmHhJZPoEgLKtKgr3qI5P3OzL6jJsVHhlhGqMPCm6xgTCR5LLZYgJcmH0uOPUf2Nll667dbdOEIewDfJTDerYKGmt3DWkSeLe_QBm7QZ87uDcC4q254k7jZPe7xbwSiCT1cjqYBPZZxEmP87SsUiFBL6PsNunZiSpAQ52AdQxsW-dLDPWCOxfh0_ldsrY1q5eV3NOjixJGN7CzXctubUmHE',
    },
    {
      title: 'Live Music Festival',
      category: 'Concert',
      venue: 'Mahalaxmi Lawns, Mumbai',
      price: '₹799',
      img: 'https://lh3.googleusercontent.com/aida/ALJJyrDBYLRU8lHcuZM5d1iv2DKKpDntpSO5Ei-XMV4OpTWzTptwAdTDxYc14MGgXhVvsq87IcAYC73SHXCUH-JeWpvtjcRiVVW3bHpnAO6BLBYiywpXOpTX3Nh6ttRevx719Uy93Ilmrycl0ry8yP_lAJpxrWsbD_gqECEyiaht7N3y6D7lOS1G8ZM0xz97llMg2ZMTv8uZj4T4KZW-dsmZIqm-wH_WEZJRF4tJihJQkMp-BShQWG-GgDNB_RuU8k4',
    },
    {
      title: 'Startup Connect India',
      category: 'Conference',
      venue: 'The Mills Courtyard, Pune',
      price: '₹999',
      img: 'https://lh3.googleusercontent.com/aida/ALJJyrADKFY-QTlThzY7XgT8OTNHIGoCrbGYYUuixKjNbIq0VhYlzkM7rajGo4lnmnXYNVKqSskCv5q6XHxz_TBACc7GiImKI5tQn2oDdomBfOIOmyd9AJUFI8I8nvzwImFsDi27ouMcaJ_haIqVI8h6gg2xxc0LUb2Y8J6UGq_qyAJFBlQx3mtuj_7tkBfIsYxnAiADvnQP3GqvEJwhYWpUheGJHJhOz-B2ar4iqb7XvIa7j8Xpb-Ig5vKGxXYK3wQ1',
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
                src="https://lh3.googleusercontent.com/aida/ALJJyrDJlloZXi1xAbBetBtXG81CkOFb8Y3a8pluPXMFjznknDSsiU8AmAK3znQ-hn80rImjbVXUDG3mDEgHjc-NvNQ9EWsdv1d_T-TpWQgy0uFsOKkZS_4ym_NtcTrMi7U4V35vIZGDWrZWfFnPb6qBzxCE1L1ljC6Ub8HtEMcdmDbU1_XXb5iS8-D7MBeEMqOu2TrVIBPFeGTczq2vMm5NFgffiLmMB2xRlxnLglP-lmPCVRvjHYaufw"
                alt="Outdoor live music festival and cultural gathering at golden hour"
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
