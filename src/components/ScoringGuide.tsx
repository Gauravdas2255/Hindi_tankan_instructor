export function ScoringGuide() {
  return (
    <section
      id="scoring-guide"
      className="no-print border border-[#E2E8F0] bg-white rounded-xl overflow-hidden"
    >
      <div className="px-6 py-4 border-b border-[#E2E8F0] bg-[#FAFBFD]">
        <h2 className="font-display text-lg font-semibold text-[#0F172A]">
          Scoring Rules &amp; Devanagari Edge Cases
        </h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          Reference notes for examiners evaluating Unicode/Mangal or legacy KrutiDev Hindi typing scripts.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0]">
        <div className="p-6 space-y-2.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            01. Word-Level Alignment
          </h3>
          <p className="text-xs text-[#475569] leading-relaxed">
            Uses dynamic-programming Levenshtein alignment weighted by character similarity. Skipping a word or inserting an extra word aligns cleanly without cascading false mistakes onto the remaining passage.
          </p>
        </div>

        <div className="p-6 space-y-2.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            02. Unicode NFC &amp; Nukta Safety
          </h3>
          <p className="text-xs text-[#475569] leading-relaxed">
            Different keyboards emit precomposed (<span className="font-hindi">ड़</span>, <span className="font-hindi">ज़</span>, <span className="font-hindi">फ़</span>) or base-plus-nukta sequences (<span className="font-hindi">ड + ़</span>). When Unicode Normalization is enabled, both forms canonicalize identically before judging.
          </p>
        </div>

        <div className="p-6 space-y-2.5">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            03. ZWJ / ZWNJ &amp; Same Encoding
          </h3>
          <p className="text-xs text-[#475569] leading-relaxed">
            Zero-width joiners (<span className="font-mono">U+200D</span>) and non-joiners (<span className="font-mono">U+200C</span>) are preserved by default and can be ignored if needed. Always ensure both texts use the same encoding — both Unicode/Mangal or both KrutiDev.
          </p>
        </div>
      </div>
    </section>
  );
}
