import { icon } from "@fortawesome/fontawesome-svg-core";
import { far } from "@fortawesome/free-regular-svg-icons";
import { fas } from "@fortawesome/free-solid-svg-icons";

const definitions = [...Object.values(fas), ...Object.values(far)],
  // Packs include aliases (e.g. `faHome` and `faHouse`), so keying by `prefix:iconName` dedupes them.
  icons: Record<string, string> = Object.fromEntries(
    definitions.map((definition) => [`${definition.prefix}:${definition.iconName}`, icon(definition).html.join("")]),
  );

export default icons;
