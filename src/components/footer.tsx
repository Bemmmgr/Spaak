import { APP_NAME } from "@/lib/constants";

const Footer = () => (
  <footer className="border-t">
    <div className="wrapper space-y-1 py-5 text-center text-sm text-muted-foreground">
      <p>
        {APP_NAME} is a demo shop. No real orders are placed, and it is not affiliated with any of the brands shown.
      </p>
      <p>Product names belong to their brands; photos are generic.</p>
    </div>
  </footer>
);

export default Footer;
