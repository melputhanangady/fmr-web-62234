import React from 'react';
import { Link } from 'react-router-dom';

const SUPPORT_EMAIL = 'support@findmyrib.com';

const Contact: React.FC = () => {
  return (
    <div className="min-h-screen gradient-subtle flex flex-col">
      <div className="flex-1 max-w-2xl mx-auto px-4 py-12 text-foreground">
        <div className="flex items-center gap-3 mb-8">
          <span className="text-4xl">💕</span>
          <h1 className="text-2xl font-bold text-primary">FindMyRib</h1>
        </div>
        <h2 className="text-xl font-semibold mb-4">Contact support</h2>
        <p className="text-muted-foreground leading-relaxed mb-6">
          Need help with your account, reporting an issue, or have a question?
          Reach out to our support team and we&apos;ll get back to you as soon as we can.
        </p>
        <p className="text-muted-foreground mb-2">Email us at:</p>
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="text-primary font-semibold hover:underline break-all"
        >
          {SUPPORT_EMAIL}
        </a>
        <div className="mt-8">
          <Link
            to="/login"
            className="inline-flex items-center text-primary font-semibold hover:underline"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Contact;
