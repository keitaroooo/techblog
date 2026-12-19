import React from "react";
import Layout from "../components/layout";
import { getSortedPostsData, AllPostsData } from "../lib/posts";
import Link from "next/link";
import Date from "../components/date";
import { GetStaticProps } from "next";

const Home = ({
  allPostsData,
}: {
  allPostsData: AllPostsData;
}): React.ReactElement => {
  return (
    <Layout id="">
      <section>
        <h2>最新記事</h2>
        <ul>
          {allPostsData.map(({ id, date, title }) => (
            <li key={id}>
              <Link href={`/posts/${id}`}>
                {title}
              </Link>
              <br />
              <small>
                <Date dateString={date} />
              </small>
            </li>
          ))}
        </ul>
        <style jsx>
          {`
            small {
              color: var(--color-neutral-solid-gray-700);
            }

            ul {
              list-style: none;
              padding: 0;
              margin: 0;
            }

            li {
              padding: 1rem 0;
              border-bottom: 1px solid var(--color-neutral-solid-gray-420);
            }
          `}
        </style>
      </section>
    </Layout>
  );
};

export const getStaticProps: GetStaticProps = async () => {
  const allPostsData = getSortedPostsData();
  return {
    props: {
      allPostsData,
    },
  };
};

export default Home;
