import { MARK } from "./mark";
import s from "./logo.module.css";

/** The year as a mark, 45 by 44 pixels. What is around it sets `--text` and `--shine`, the fills of the block and of the light on it. */
export const Logo = () => <i className={s.logo} style={{ clipPath: `path(evenodd, "${MARK}")` }} aria-hidden="true" />;
