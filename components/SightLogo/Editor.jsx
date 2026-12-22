import React, {
  useContext, useEffect, useRef, useState,
} from 'react';
import PropTypes from 'prop-types';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import Typography from '@material-ui/core/Typography';
import Preview from './Preview';

export function LogoEditor({
  http, sight, canEdit, onSaved,
}) {
  const input = useRef(null);
  const [pending, setPending] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!pending) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(pending);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [pending]);

  const cancel = () => {
    setPending(null);
    setRemoving(false);
    setError('');
    setMessage('');
  };
  const select = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    input.current.value = ''; // allow selecting the same file again
    cancel();
    if (!['image/png', 'image/jpeg'].includes(file.type) || !file.size) {
      setError('Wybierz plik PNG lub JPG.');
    } else if (file.size > 2 * 1024 * 1024) {
      setError('Plik jest za duży. Wybierz logo do 2 MB.');
    } else {
      setPending(file);
    }
  };
  const save = async () => {
    if (busy || (!pending && !removing)) return;
    setBusy(true);
    setError('');
    const path = `/sights/${sight.id}/logo`;
    try {
      let url = null;
      if (removing) {
        await http.delete(path);
      } else {
        const result = await http.put(path, pending, { headers: { 'Content-Type': pending.type } });
        url = result.data.logoUrl;
        if (!url) throw new Error();
      }
      onSaved(url);
      try {
        window.localStorage.setItem('hp.sightLogo.updated', String(Date.now()));
      } catch (e) {
        // The picker also refreshes on focus if storage is disabled.
      }
      cancel();
      setMessage(removing ? 'Usunięto logo obiektu.' : 'Zapisano logo obiektu.');
    } catch (err) {
      const code = err.response && err.response.status;
      if (code === 403) setError('Nie masz uprawnień do zmiany logo tego obiektu.');
      else if ([400, 409, 413, 415, 422].includes(code)) {
        setError('Sprawdź plik. Wybierz PNG lub JPG do 2 MB, do 4096 px na bok i do 8 mln pikseli.');
      } else setError('Nie udało się potwierdzić zmiany. Odśwież obiekt i sprawdź logo.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <section aria-label="Logo obiektu" style={{ marginBottom: 24 }}>
      <Typography variant="h6">Logo obiektu</Typography>
      <div style={{
        display: 'flex',
        gap: 18,
        alignItems: 'center',
        flexWrap: 'wrap',
        marginTop: 10,
        padding: 16,
        border: '1px solid #d5dfe6',
        borderRadius: 6,
      }}
      >
        <Preview large name={sight.name} logoUrl={preview || sight.logoUrl} />
        <div style={{ flex: '1 1 270px', minWidth: 0, overflowWrap: 'anywhere' }}>
          <Typography variant="subtitle1">{sight.name}</Typography>
          <Typography>
            Logo w karuzeli bonów jest wspólne dla wszystkich wersji językowych.
          </Typography>
          {!pending && (
            <Typography color="textSecondary">
              {sight.logoUrl
                ? 'Po usunięciu logo strona pokaże dotychczasową grafikę z WordPressa lub nazwę obiektu.'
                : 'Bez własnego logo strona pokaże grafikę z WordPressa, jeśli jest dostępna, lub nazwę obiektu.'}
            </Typography>
          )}
          {canEdit && (
            <React.Fragment>
              {!removing && <Typography color="textSecondary">PNG lub JPG do 2 MB. Najlepiej wybierz PNG z przezroczystym tłem.</Typography>}
              <input ref={input} hidden type="file" accept="image/png,image/jpeg" aria-label="Plik logo" onChange={select} disabled={busy} />
              {pending && <Typography>{`Podgląd przed zapisem – ${pending.name}`}</Typography>}
              {removing && <Typography>Usunąć logo obiektu z karuzeli?</Typography>}
              <div style={{
                display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10,
              }}
              >
                {pending || removing ? (
                  <React.Fragment>
                    <Button
                      disabled={busy}
                      variant="contained"
                      color="primary"
                      onClick={save}
                      style={{ backgroundColor: removing ? '#b4193c' : '#00766b', color: '#fff' }}
                    >
                      {removing ? 'Potwierdź usunięcie' : 'Zapisz logo'}
                    </Button>
                    <Button disabled={busy} onClick={cancel}>Anuluj</Button>
                  </React.Fragment>
                ) : (
                  <React.Fragment>
                    <Button disabled={busy} color="primary" variant="outlined" onClick={() => input.current.click()}>
                      {sight.logoUrl ? 'Zmień logo' : 'Dodaj logo'}
                    </Button>
                    {sight.logoUrl && (
                      <Button disabled={busy} onClick={() => { cancel(); setRemoving(true); }}>
                        Usuń logo
                      </Button>
                    )}
                  </React.Fragment>
                )}
              </div>
            </React.Fragment>
          )}
          {error && <Typography color="error" role="alert">{error}</Typography>}
          <Typography role="status">{busy ? 'Zapisuję…' : message}</Typography>
        </div>
      </div>
    </section>
  );
}

LogoEditor.propTypes = {
  http: PropTypes.shape({ put: PropTypes.func, delete: PropTypes.func }).isRequired,
  sight: PropTypes.shape({
    id: PropTypes.number.isRequired, name: PropTypes.string.isRequired, logoUrl: PropTypes.string,
  }).isRequired,
  canEdit: PropTypes.bool.isRequired,
  onSaved: PropTypes.func.isRequired,
};

export default function Editor(props) {
  const { store } = useContext(ReactReduxContext);
  return <LogoEditor http={store.logicMiddleware.httpClient} {...props} />;
}
