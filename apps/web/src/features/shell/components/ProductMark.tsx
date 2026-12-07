// The product mark (F-051 FR-046): a rounded square with the first letter of the app's name, drawn from tokens. It
// replaces the logo file, so a profile's brand changes it with no image and no organisation's logo is ever shown.

export function ProductMark({ appName, altText }: { appName: string; altText: string }) {
  return (
    <span className="product-mark" role="img" aria-label={altText} data-testid="shell-logo">
      {appName.charAt(0).toUpperCase()}
    </span>
  );
}
