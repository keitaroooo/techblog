import React from 'react';
import Link from 'next/link';

const AboutHeader = ({ siteTitle }: { siteTitle: string }): React.ReactElement => {
  return (
    <section>
      <h1>
        <Link href="/">
          <img src="/logo.svg" alt="" width={32} height={32} />
          {siteTitle}
        </Link>
      </h1>
      <nav>
        <ul>
          <li key="Profile">
            <Link href="/about">
              Profile
            </Link>
          </li>
          <li key="Skills">
            <Link href="/about/skills">
              Skills
            </Link>
          </li>
          <li key="Works">
            <Link href="/about/works">
              Works
            </Link>
          </li>
        </ul>
      </nav>
      <style jsx>{`
        section {
          display: flex;
          align-items: center;
          background-color: var(--color-neutral-white);
          padding: 1rem;
        }
        h1 {
          margin: 0;
          padding: 0;
          font-size: 1.25rem;
          line-height: 1.4;
        }
        h1 :global(a),
        h1 :global(a:hover),
        h1 :global(a:visited),
        h1 :global(a:focus-visible) {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          color: var(--color-neutral-solid-gray-900);
          text-decoration: none;
          background: none;
        }
        h1 :global(img) {
          display: block;
          width: 32px;
          height: 32px;
        }
        li :global(a),
        li :global(a:hover),
        li :global(a:visited) {
          color: var(--color-neutral-solid-gray-900);
          text-decoration: none;
        }
        li :global(a:hover) {
          color: var(--color-primitive-green-800);
        }
        ul {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
        }
        li {
          margin: 0 0 0 1rem;
        }
        nav {
          margin: 0 0 0 auto;
          padding: 0 1rem 0 0;
        }
      `}</style>
    </section>
  );
};

export default AboutHeader;
