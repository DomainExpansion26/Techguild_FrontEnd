// [TechGuild Update: 21-09-2026] Profile card display, ranking & verification tags
// [TechGuild Update: 28-09-26] Added logoUrl/logo prop support with fallback validation & logo image render in avatar block
import Icon from '@/Components/icons/Icon';
import { APP_STRINGS } from '@/constants/string';
import { CARD_SIZES, ICON_SIZES } from '@/constants/sizes';
import { COLORS } from "@/constants";

export default function GuildCard({
  guildCard,
  name,
  companyName,
  category,
  subtitle,
  logoInitials,
  // [28-09-26] New: logo image support (logoUrl/logo) with guild fallbacks
  logoUrl,
  logo,
  starRating,
  verifiedText = APP_STRINGS.CARDS.GUILD.VERIFIED_CLIENT,
  location,
  website,
  portfolio,
  skills = [],
  rank,
  guildId,
  memberSince,
  className = '',
  style = {},
  delay,
  width = CARD_SIZES.GUILD_CARD.DEFAULT_WIDTH,
  height = CARD_SIZES.GUILD_CARD.DEFAULT_HEIGHT,
  ...props
}) {
  const STRINGS = APP_STRINGS.CARDS.GUILD;
  const SIZES_CFG = CARD_SIZES.GUILD_CARD;
  const g = guildCard || {};
  const displayName = name || companyName || g.name || g.companyName || STRINGS.DEFAULT_NAME;
  const displaySubtitle = subtitle || category || g.subtitle || g.category || STRINGS.DEFAULT_CATEGORY;
  const isCustomSubtitle = Boolean(subtitle || (category && category.toLowerCase() === category));
  const displayInitials =
    logoInitials ||
    g.logoInitials ||
    (displayName
      ? (displayName.trim().includes(' ')
        ? displayName.trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()
        : (displayName.toUpperCase().startsWith('NEX') ? STRINGS.DEFAULT_INITIALS : displayName.slice(0, 2).toUpperCase()))
      : STRINGS.DEFAULT_INITIALS);
  // [28-09-26] Resolve display logo with placeholder/garbage-value guard
  const rawLogo = logoUrl || logo || g.logoUrl || g.logo_url || g.logo || null;
  const displayLogo =
    typeof rawLogo === 'string' &&
    rawLogo.trim() &&
    !['logo_url', 'avatar_url', 'string', 'null', 'undefined'].includes(rawLogo.trim()) &&
    !rawLogo.startsWith('https://storage.example.com/')
      ? rawLogo
      : null;
  const displayStars = starRating !== undefined ? starRating : (g.starRating !== undefined ? g.starRating : 4);
  const displayLocation = location || g.location || STRINGS.DEFAULT_LOCATION;

  // Support both portfolio and website props
  const rawPortfolio = portfolio || g.portfolio;
  const rawWebsite = website || g.website;
  const displayLinkText = rawPortfolio
    ? (rawPortfolio.startsWith('Portfolio:')
      ? rawPortfolio
      : `Portfolio: ${rawPortfolio.replace(/^https?:\/\//, '').replace(/\/$/, '')}`)
    : (rawWebsite
      ? (rawWebsite.startsWith(STRINGS.PREFIX_WEBSITE)
        ? rawWebsite
        : `${STRINGS.PREFIX_WEBSITE} ${rawWebsite.replace(/^https?:\/\//, '').replace(/\/$/, '')}`)
      : `${STRINGS.PREFIX_WEBSITE} ${STRINGS.DEFAULT_WEBSITE}`);

  const displaySkills = Array.isArray(skills) && skills.length > 0
    ? skills
    : (Array.isArray(g.skills) && g.skills.length > 0 ? g.skills : []);

  const displayRank = rank || g.rank || STRINGS.DEFAULT_RANK;
  const displayGuildId = guildId || g.guildId || STRINGS.DEFAULT_GUILD_ID;
  const displayMemberSince = memberSince || g.memberSince || STRINGS.DEFAULT_MEMBER_SINCE;

  const combinedStyle = {
    ...(width ? { width, maxWidth: '100%' } : {}),
    ...(height ? { height, minHeight: height } : {}),
    ...(delay ? { animationDelay: delay } : {}),
    ...style,
  };

  return (
    <div
      className={`guild-card-variant-root ${className}`}
      style={{
        position: 'relative',
        width: width || SIZES_CFG.DEFAULT_WIDTH,
        height: height || SIZES_CFG.DEFAULT_HEIGHT,
        minHeight: height || SIZES_CFG.DEFAULT_HEIGHT,
        maxWidth: '100%',
        aspectRatio: SIZES_CFG.ASPECT_RATIO,
        overflow: 'hidden',
        borderRadius: SIZES_CFG.BORDER_RADIUS,
        color: COLORS.white,
        background: 'linear-gradient(132deg, #092055 0%, #0d2c6e 35%, #0f3984 70%, #124095 100%)',
        boxShadow: '0 10px 24px rgba(7, 25, 66, 0.35)',
        isolation: 'isolate',
        boxSizing: 'border-box',
        ...combinedStyle,
      }}
      {...props}
    >
      {/* Background Gradient Accent */}
      <div
        className="tg-s-15k1wq"
      />

      {/* HEADER */}
      <div
        className="tg-s-1bx8s7"
      >
        <div className="tg-s-18chls">
          <span className="tg-s-1h0wwp">{STRINGS.BRAND_FIRST}</span>
          <span className="tg-s-m2umms">{STRINGS.BRAND_SECOND}</span>
        </div>
        <span
          className="tg-s-1k7tu5"
        >
          {STRINGS.BADGE_LABEL}
        </span>
      </div>

      {/* MAIN CONTENT BODY */}
      <div
        className="tg-s-ak9167"
      >
        {/* LOGO / INITIALS BOX */}
        <div
          className="tg-s-1h5pe9"
        >
          <div
            className="tg-s-1qt73e"
          >
            <div
              className="tg-s-2zjvbn"
            >
              {/* [28-09-26] Render logo image when valid, else initials fallback */}
              {displayLogo ? (
                <img
                  src={displayLogo}
                  alt={displayName}
                  className="tg-s-1tieks"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : (
                displayInitials
              )}
            </div>
          </div>

          {/* CHECK BADGE */}
          <span
            aria-label="Verified"
            className="tg-s-1dw6xp"
          >
            <Icon name="Check" size={ICON_SIZES['2XS']} color={COLORS.white} strokeWidth={3.5} />
          </span>
        </div>

        {/* INFO COLUMN */}
        <div
          className="tg-s-zwvblg"
        >
          <div
            className="tg-s-8ni71b"
          >
            {displayName}
          </div>

          <div
            style={{
              margin: '0 0 5px',
              fontSize: 'clamp(7.5px, 0.72vw, 9.5px)',
              lineHeight: 1.1,
              fontWeight: 600,
              letterSpacing: isCustomSubtitle ? '0.01em' : '0.12em',
              color: isCustomSubtitle ? '#cbd5e1' : '#60a5fa',
              textTransform: isCustomSubtitle ? 'none' : 'uppercase',
            }}
          >
            {displaySubtitle}
          </div>

          {/* STARS */}
          <div
            className="tg-s-9oigrr"
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <Icon
                name="Star"
                key={i}
                size={ICON_SIZES['2XS']}
                fill={i < displayStars ? '#ffc107' : 'none'}
                color={i < displayStars ? '#ffc107' : '#3b82f6'}
                strokeWidth={1.5}
              />
            ))}
          </div>

          {/* VERIFIED PILL */}
          {verifiedText && (
            <div
              className="tg-s-16sas3"
            >
              <Icon name="Shield" size={ICON_SIZES['2XS']} color={COLORS.white} strokeWidth={2} />
              <span>{verifiedText}</span>
            </div>
          )}

          {/* LOCATION */}
          {displayLocation && (
            <div
              className="tg-s-1hnugd"
            >
              <div
                className="tg-s-1fetow"
              >
                <Icon name="MapPin" size={ICON_SIZES['2XS']} color={COLORS.white} strokeWidth={1.8} />
              </div>
              <span className="tg-s-48yi1j">
                {displayLocation}
              </span>
            </div>
          )}

          {/* PORTFOLIO / WEBSITE */}
          {displayLinkText && (
            <div
              className="tg-s-18xkrn"
            >
              <div
                className="tg-s-1fetow"
              >
                <Icon name="Globe" size={ICON_SIZES['2XS']} color={COLORS.white} strokeWidth={1.8} />
              </div>
              <span className="tg-s-48yi1j">
                {displayLinkText}
              </span>
            </div>
          )}

          {/* SKILLS PILLS INSIDE GUILD CARD */}
          {displaySkills && displaySkills.length > 0 && (
            <div
              className="tg-s-9olix2"
            >
              {displaySkills.slice(0, 4).map((skill, index) => (
                <span
                  key={index}
                  className="tg-s-cvah4v"
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CSS SHIELD BACKGROUND + GOLD RANK LETTER */}
      <div
        className="tg-s-o0po8j"
        aria-hidden="true"
      >
        {/* Back Shield */}
        <span
          className="tg-s-14iizf"
        />
        {/* Front Shield */}
        <span
          className="tg-s-efl9zp"
        />
        {/* Gold Rank Letter */}
        <span
          className="tg-s-e5waxl"
        >
          {displayRank}
        </span>
      </div>

      {/* FOOTER */}
      <div
        className="tg-s-18jc14"
      >
        <div>
          <span
            className="tg-s-162u40"
          >
            {STRINGS.LABEL_GUILD_ID}
          </span>
          <span
            className="tg-s-1y4sge"
          >
            {displayGuildId}
          </span>
        </div>

        <div className="tg-s-126zcu">
          <span
            className="tg-s-162u40"
          >
            {STRINGS.LABEL_MEMBER_SINCE}
          </span>
          <span
            className="tg-s-1y4sge"
          >
            {displayMemberSince}
          </span>
        </div>
      </div>
    </div>
  );
}
