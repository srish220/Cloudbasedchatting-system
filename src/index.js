import React, { useEffect, useState } from "react";
import ReactDOM from "react-dom";
import App from "./App";
import * as serviceWorker from "./serviceWorker";
import {
  BrowserRouter as Router,
  Switch,
  Route,
  withRouter,
} from "react-router-dom";
import { Provider, connect } from "react-redux";
import { createStore } from "redux";

import Register from "./components/Auth/Register/Register.component";
import Login from "./components/Auth/Login/Login.component";
import firebase from "./server/firebase";
import { combinedReducers } from "./store/reducer";
import { setUser } from "./store/actioncreator";
import { AppLoader } from "./components/AppLoader/AppLoader.component";

import "semantic-ui-css/semantic.min.css";

const store = createStore(combinedReducers);

const Index = (props) => {
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = firebase.auth().onAuthStateChanged((user) => {
      if (user) {
        props.setUser(user);

        if (
          props.location.pathname === "/login" ||
          props.location.pathname === "/register"
        ) {
          props.history.push("/");
        }
      } else {
        props.setUser(null);

        if (props.location.pathname !== "/register") {
          props.history.push("/login");
        }
      }

      setAuthLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [props.history, props.location.pathname, props.setUser]);

  if (authLoading) {
    return <AppLoader loading={true} />;
  }

  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/" component={App} />
    </Switch>
  );
};

const mapStateToProps = (state) => {
  return {
    currentUser: state.user.currentUser,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    setUser: (user) => {
      dispatch(setUser(user));
    },
  };
};

const IndexWithRouter = withRouter(
  connect(mapStateToProps, mapDispatchToProps)(Index)
);

ReactDOM.render(
  <React.StrictMode>
    <Provider store={store}>
      <Router>
        <IndexWithRouter />
      </Router>
    </Provider>
  </React.StrictMode>,
  document.getElementById("root")
);

serviceWorker.unregister();