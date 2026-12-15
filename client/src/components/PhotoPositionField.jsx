import ImagePositionField from "./ImagePositionField.jsx";
import { isVideoUrl } from "./HeroBgMedia.jsx";
import { cleanPosition, formatPosition, parsePosition } from "../utils/imagePosition.js";

/**
 * Admin: drag a just-uploaded photo to choose which part stays in view where
 * the site crops it (heroes, section backgrounds, card photos). `value` and
 * `onChange` use the saved "X% Y%" string (null = centred). The frame has the
 * shape of the place the photo is shown on a computer screen (`aspectRatio`).
 * Nothing shows for a video or when there is no image yet.
 */
export default function PhotoPositionField({ imageUrl, value, onChange, aspectRatio = 3, label = "จัดตำแหน่งรูป — ลากรูปในกรอบเพื่อเลือกส่วนที่จะแสดง" }) {
  if (!imageUrl || isVideoUrl(imageUrl)) return null;
  const { x, y } = parsePosition(value);
  const moved = cleanPosition(value) && cleanPosition(value) !== "50% 50%";
  return (
    <div className="photo-position">
      <span className="admin-edit-sidebar__label">{label}</span>
      <ImagePositionField
        imageUrl={imageUrl}
        positionX={x}
        positionY={y}
        aspectRatio={aspectRatio}
        onChange={(p) => onChange(formatPosition(p))}
      />
      {moved && (
        <button type="button" className="btn photo-position__reset" onClick={() => onChange(null)}>
          กลับไปกึ่งกลาง
        </button>
      )}
    </div>
  );
}
