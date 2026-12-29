import React from "react";
import { hasArabicScript, splitArabicSegments } from "../utils/arabic";

interface ArabicTextProps {
  text?: string | null;
  className?: string;
}

/**
 * Renders mixed Indonesian and Arabic text cleanly so Arabic runs
 * automatically use Amiri/Noto Naskh Arabic with RTL direction and proper harakat spacing.
 */
export const ArabicText: React.FC<ArabicTextProps> = ({ text, className }) => {
  if (!text) return null;
  if (!hasArabicScript(text)) {
    return className ? <span className={className}>{text}</span> : <>{text}</>;
  }
  const segments = splitArabicSegments(text);
  const content = segments.map((seg, idx) =>
    seg.isArabic ? (
      <span key={idx} className="arabic-text" dir="rtl" lang="ar">
        {seg.text}
      </span>
    ) : (
      <React.Fragment key={idx}>{seg.text}</React.Fragment>
    )
  );
  return className ? <span className={className}>{content}</span> : <>{content}</>;
};
