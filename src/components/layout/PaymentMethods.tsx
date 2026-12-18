export type PaymentLabels = { methods: string; ideal: string; applePay: string; googlePay: string };

// The officials marks of public/brand/betaalmethodes (see its LEESMIJ.md), shown as they are: all the same
// height, never recoloured, no tile or border, free space around them. The width follows each file's own
// proportions (viewBox) and is set only so the page does not shift while they load.
// "Equally high" is the height of the mark you see, not of the file: google-pay.svg has a viewBox of 1094 x 742
// with the pill itself only 400 units high (y 170 to 570), so at 40 px the pill would be 21.6 px. Its box is 72 px
// (the pill 38.8 px, within 2 px of the 40 px of the other two, whose files are cropped to the mark). The file is not
// edited; see public/brand/betaalmethodes/LEESMIJ.md.
const LOGOS = [
  { file: "ideal-wero", label: "ideal", ratio: 480 / 182, height: 40, size: "h-10" },
  { file: "apple-pay", label: "applePay", ratio: 165.52107 / 105.9651, height: 40, size: "h-10" },
  { file: "google-pay", label: "googlePay", ratio: 1094 / 742, height: 72, size: "h-18" },
] as const;

/**
 * The ways to pay (D-05), as logos and as text: the text covers "credit card", which has no logo on
 * purpose (Visa and Mastercard ask the owner's own agreement) and is what a search engine or a screen reader
 * reads. Plain <img>: SVG files from the brand kits, which the image optimiser must not touch.
 */
export function PaymentMethods({ labels, className = "" }: { labels: PaymentLabels; className?: string }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <p className="text-body-sm">{labels.methods}</p>
      {/* The clear space: at least a quarter of the logo height (Apple: 10 px of 40) is the padding around the row; the gap between is larger. */}
      <ul className="flex flex-wrap items-center gap-4 p-2.5">
        {LOGOS.map((logo) => (
          <li key={logo.file} className="flex">
            {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
            <img
              src={`/brand/betaalmethodes/${logo.file}.svg`}
              alt={labels[logo.label]}
              width={Math.round(logo.height * logo.ratio)}
              height={logo.height}
              loading="lazy"
              decoding="async"
              className={`${logo.size} w-auto`}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
