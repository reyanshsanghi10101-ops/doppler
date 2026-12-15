import { CAFE } from '../data'
import { PageHead, useMeta } from '../ui'

export function About() {
  useMeta('About Doppler', 'The story of Doppler Coffee in C-Scheme, Jaipur: specialty coffee, an all-day kitchen and a community space under the neem trees.')
  return (
    <>
      <PageHead img="espresso-bar.jpg" alt="The espresso bar under its timber and glass roof" pos="50% 45%" title="About Doppler" text="Shifting perspectives on coffee and community." />
      <section className="story">
        <div>
          <h2>A slow coffee house in C-Scheme.</h2>
        </div>
        <div className="story-text">
          <p>Doppler sits in an old brick building on Kamla Marg, under neem trees and a glass roof. It’s built for staying: a curved espresso bar in the middle, a slow bar for pour-overs, a kitchen that cooks from breakfast to late, and a courtyard where nobody hurries you out.</p>
          <p>The name is about perspective. The same coffee tastes different depending on where you’re standing, who you’re with and how long you stay. We try to make room for all of that: good coffee, familiar faces and new conversations.</p>
          <p className="sign">{CAFE.tagline}.</p>
        </div>
      </section>

      <section className="coffee photo-bg" id="coffee">
        <img className="bg" src="img/espresso-sign.jpg" alt="The espresso bar sign above a La Marzocco machine and pour-over drippers" loading="lazy" style={{ objectPosition: '50% 22%' }} />
        <div className="coffee-panel">
          <h2>The coffee</h2>
          <dl>
            <div><dt>Espresso bar</dt><dd>Pulled on a La Marzocco. Flat whites, cortados and the house OG Doppler.</dd></div>
            <div><dt>Slow bar</dt><dd>Pour-overs on the drippers, with beans that change through the season. Ask what’s on today.</dd></div>
            <div><dt>Coffee lab</dt><dd>Where new drinks get tested on regulars before they reach the menu.</dd></div>
          </dl>
        </div>
      </section>

      <section className="people">
        <h2>The people</h2>
        <div className="people-grid">
          <figure><img src="img/chef-pass.jpg" alt="The chef plating at the kitchen pass" loading="lazy" /><figcaption><b>The kitchen</b>An all-day menu of continental and fusion plates, from Turkish eggs to pizzette on 48-hour dough.</figcaption></figure>
          <figure><img src="img/chia-pour.jpg" alt="A pour at the bar, beside the grinders" loading="lazy" /><figcaption><b>The bar</b>Baristas who’ll talk you through the slow bar or just make the flat white you always have.</figcaption></figure>
          <figure><img src="img/curtains.jpg" alt="Linen curtains framing tables of people talking" loading="lazy" /><figcaption><b>The floor</b>The people who find you a table, remember your order and keep the courtyard calm.</figcaption></figure>
        </div>
        <p className="preview-note">Team names and portraits come from the photo shoot.</p>
      </section>

      <section className="happen">
        <h2>Community</h2>
        <div className="happen-grid">
          {([
            ['chef-pass.jpg', 'Chef’s Table', 'A family meal for the people behind every plate, and the community behind every meal.', 'The chef plating at the kitchen pass', '#/reserve?space=chefs-table'],
            ['coffee-lab.jpg', 'Coffee lab nights', 'Beta-testing nights for new drinks. Taste them first and tell the team what you think.', 'A coffee lab night', '#/drops'],
            ['screening.jpg', 'Film nights', 'Films on the big screen in the screening room, with cold brew and couches.', 'The screening room', '#/reserve?space=screening'],
          ] as const).map(([img, t, d, alt, href]) => (
            <a key={t} href={href} className="happen-card">
              <img src={`img/${img}`} alt={alt} loading="lazy" />
              <h3>{t}</h3>
              <p>{d}</p>
            </a>
          ))}
        </div>
      </section>
    </>
  )
}
