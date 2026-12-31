---
layout: contact
title: Contact VoluLabs
description: Questions about VoluDoc, custom theme contributions, or migrating an existing docs site? Send us a note.
form:
  title: Send a message
  subtitle: Fill out the form below—works statically with Formspree, Web3Forms, Netlify Forms, or zero-backend mailto.
  provider: mailto
  email: hello@volulabs.dev
  showSubject: true
  nameLabel: Name
  namePlaceholder: Alex Rivera
  emailLabel: Email
  emailPlaceholder: alex@company.com
  subjectLabel: Topic
  subjectPlaceholder: Custom theme, migration, or partnership
  messageLabel: Message
  messagePlaceholder: Tell us about the site you are building with VoluDoc...
  buttonLabel: Send message
  note: Replies typically arrive within one business day.
  successMessage: "Thanks for reaching out! Set form.action (Formspree / Web3Forms) or provider: netlify in contact.md for direct backend delivery."
---

## Connect a live static form backend

To deliver submissions directly to your inbox or Slack without a backend server, add one of these snippets to `contact.md` frontmatter:

### Formspree
```yaml
form:
  provider: formspree
  action: https://formspree.io/f/your-form-id
```

### Web3Forms
```yaml
form:
  provider: web3forms
  action: https://api.web3forms.com/submit
  accessKey: your-web3forms-access-key
```

### Netlify Forms
```yaml
form:
  provider: netlify
  formName: contact
```
