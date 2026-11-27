import { useAPIToken, useAPITokenMutation } from '@karrio/hooks/api-token';
import React, { useContext, useRef, useState } from 'react';
import { Notifier, Notify } from '../components/notifier';
import { NotificationType } from '@karrio/types';
import { useLoader } from '../components/loader';
import { useUser } from '@karrio/hooks/user';


export const GenerateAPIModal= ({ children }): JSX.Element =>  {
  const { notify } = useContext(Notify);
  const mutation = useAPITokenMutation();
  const { loading, setLoading } = useLoader();
  const password = useRef<HTMLInputElement>(null);
  const { query: { data: { user } = {} } } = useUser();
  const { query: { data: { token } = {} } } = useAPIToken();
  const [isActive, setIsActive] = useState<boolean>(false);

  const handleSubmit = async (evt: React.FormEvent<HTMLFormElement>) => {
    evt.preventDefault();
    try {
      setLoading(true);
      await mutation.updateToken.mutateAsync({ refresh: true, key: token!.key, password: password.current?.value });
      setLoading(false);
      setIsActive(false);
      notify({ type: NotificationType.success, message: "Neuer Token erfolgreich erzeugt!" });
    } catch (err) {
      setLoading(false);
    }
  };
  const close = (evt: React.MouseEvent) => {
    evt.preventDefault();
    setIsActive(false);
  }

  return (
    <>
      <Notifier>
        <div onClick={() => setIsActive(true)}>
          {children}
        </div>

        <div className={`modal ${isActive ? "is-active" : ""}`}>
          <div className="modal-background"></div>
          {isActive && <form className="modal-card" onSubmit={handleSubmit}>
            <section className="modal-card-body modal-form">
              <div className="form-floating-header p-4">
                <span className="has-text-weight-bold is-size-6">API-Schlüssel neu erzeugen</span>
              </div>
              <div className="p-3 my-4"></div>

              <div className="notification is-warning is-light">
                Dadurch wird der aktuelle API-Schlüssel deaktiviert und ein neuer erzeugt. Es empfiehlt sich, den Sicherheitsverlauf auf Ereignisse zu diesem Schlüssel zu prüfen. Mit diesem Schlüssel angelegte Webhook-Endpunkte bleiben auch nach dem Neuerzeugen aktiv.
              </div>

              <hr className="mt-1 mb-2" style={{ height: '1px' }} />

              <p className="is-size-6 mt-3 mb-1 has-text-weight-bold">Zusätzliche Authentifizierung erforderlich</p>
              <p className="is-size-7 mb-5">Zum Fortfahren bitte das Passwort eingeben.</p>

              <div className="field">
                <label className="label">E-Mail</label>
                <input className="input is-small"
                  id="email"
                  name="name"
                  type="text"
                  value={user?.email}
                  disabled
                />
              </div>

              <div className="field">
                <label className="label">Passwort</label>
                <input className="input is-small"
                  id="id_password"
                  name="password"
                  type="password"
                  placeholder="Passwort"
                  required
                  ref={password}
                />
              </div>

              <div className="p-3 my-5"></div>
              <div className="form-floating-footer has-text-centered p-1">
                <button className="button is-default m-1 is-small" onClick={close} disabled={loading}>
                  <span>Abbrechen</span>
                </button>
                <button className={`button is-primary ${loading ? 'is-loading' : ''} m-1 is-small`}
                  disabled={loading} type="submit">
                  <span>Bestätigen</span>
                </button>
              </div>
            </section>
          </form>}
          <button className="modal-close is-large has-background-dark" aria-label="close" onClick={close}></button>
        </div>
      </Notifier>
    </>
  )
};
