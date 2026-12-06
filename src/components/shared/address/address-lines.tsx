import type { ShippingAddress } from "@/types";

/** An address as it is written on a parcel. */
const AddressLines = ({ address }: { address: ShippingAddress }) => (
  <address className="text-sm not-italic leading-6">
    <span className="block font-medium">{address.fullName}</span>
    <span className="block">{address.streetAddress}</span>
    <span className="block">
      {address.postalCode} {address.city}
    </span>
    <span className="block text-muted-foreground">{address.country}</span>
  </address>
);

export default AddressLines;
