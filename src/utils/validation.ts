export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s()-]{7,20}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  return PHONE_RE.test(trimmed) && digits.length >= 7;
}

export interface CheckoutFormInput {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  deliveryMethod: 'Courier Delivery (Illustrative)' | 'Lagos Hub Pickup (Illustrative)';
}

export function validateCheckoutForm(input: CheckoutFormInput): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter recipient full name.';
  }
  if (!isValidEmail(input.email)) {
    errors.email = 'Please enter a valid email address for order confirmation.';
  }
  if (!isValidPhone(input.phone)) {
    errors.phone = 'Please enter a valid phone number (minimum 7 digits).';
  }
  if (input.deliveryMethod === 'Courier Delivery (Illustrative)') {
    if (!input.street.trim() || input.street.trim().length < 5) {
      errors.street = 'Delivery street address is required.';
    }
    if (!input.city.trim()) {
      errors.city = 'City or LGA is required.';
    }
    if (!input.state.trim()) {
      errors.state = 'Please select a delivery state.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface DistributorApplicationInput {
  applicantName: string;
  businessName: string;
  email: string;
  phone: string;
  territoryState: string;
  city: string;
  channelFocus: string;
  acceptedConsent: boolean;
}

export function validateDistributorApplication(
  input: DistributorApplicationInput
): ValidationResult {
  const errors: Record<string, string> = {};

  if (!input.applicantName.trim() || input.applicantName.trim().length < 2) {
    errors.applicantName = 'Full legal name is required.';
  }
  if (!input.businessName.trim() || input.businessName.trim().length < 2) {
    errors.businessName = 'Business or salon trading name is required.';
  }
  if (!isValidEmail(input.email)) {
    errors.email = 'Valid business or personal email is required.';
  }
  if (!isValidPhone(input.phone)) {
    errors.phone = 'Valid Nigerian or international phone number is required.';
  }
  if (!input.territoryState.trim()) {
    errors.territoryState = 'Select your primary operating state.';
  }
  if (!input.city.trim()) {
    errors.city = 'Enter your city or town.';
  }
  if (!input.channelFocus.trim()) {
    errors.channelFocus = 'Describe your planned retail or salon distribution channel.';
  }
  if (!input.acceptedConsent) {
    errors.acceptedConsent = 'Consent to application review and data privacy notice is required.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateContactForm(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) errors.name = 'Name is required.';
  if (!isValidEmail(input.email)) errors.email = 'Enter a valid email address.';
  if (!input.subject.trim()) errors.subject = 'Please specify a topic or subject.';
  if (!input.message.trim() || input.message.trim().length < 10) {
    errors.message = 'Please provide a brief enquiry (at least 10 characters).';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
