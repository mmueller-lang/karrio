import { useAPIMetadata } from "@karrio/hooks/api-metadata";

export const Footer = (): JSX.Element => {
  const { references } = useAPIMetadata();

  return (
    <footer className="footer p-0 pt-6">
      <div className="content columns">
        <div className="column has-text-right-desktop">
          <a
            className="button is-white footer-api-reference-link"
            target="_blank"
            rel="noreferrer"
            href={references.OPENAPI}
          >
            <span>API-Referenz</span>
            <span className="icon is-small">
              <i className="fas fa-external-link-alt"></i>
            </span>
          </a>
          <a
            className="button is-white footer-api-reference-link"
            target="_blank"
            rel="noreferrer"
            href={references.GRAPHQL}
          >
            <span>GraphQL</span>
            <span className="icon is-small">
              <i className="fas fa-external-link-alt"></i>
            </span>
          </a>
          <a
            className="button is-white footer-docs-link"
            target="_blank"
            rel="noreferrer"
            href="https://docs.karrio.io"
          >
            <span>Doku</span>
            <span className="icon is-small">
              <i className="fas fa-external-link-alt"></i>
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
};
