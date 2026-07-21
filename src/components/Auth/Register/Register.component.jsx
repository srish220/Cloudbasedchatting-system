import React, { useState } from "react";
import {
  Grid,
  Form,
  Segment,
  Header,
  Button,
  Message,
} from "semantic-ui-react";
import { useHistory } from "react-router-dom";

import firebase from "../../../server/firebase";
import "../Auth.css";
import cloudchat from "./cloudchat.png";

const initialUser = {
  userName: "",
  email: "",
  password: "",
  confirmpassword: "",
};

const Register = () => {
  const history = useHistory();

  const [userState, setUserState] = useState(initialUser);
  const [errorState, setErrorState] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const handleInput = (event) => {
    const { name, value } = event.target;

    setUserState((currentState) => ({
      ...currentState,
      [name]: value,
    }));
  };

  const validateForm = () => {
    const errors = [];

    if (
      !userState.userName.trim() ||
      !userState.email.trim() ||
      !userState.password ||
      !userState.confirmpassword
    ) {
      errors.push({
        message: "Please fill in all fields.",
      });
    }

    if (userState.password.length < 8) {
      errors.push({
        message: "Password must contain at least 8 characters.",
      });
    }

    if (userState.password !== userState.confirmpassword) {
      errors.push({
        message: "Password and Confirm Password do not match.",
      });
    }

    setErrorState(errors);

    return errors.length === 0;
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    setErrorState([]);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    let createdFirebaseUser = null;

    try {
      const username = userState.userName.trim();
      const email = userState.email.trim().toLowerCase();

      console.log("Starting registration for:", email);

      // 1. Create Firebase Authentication user.
      const userCredential = await firebase
        .auth()
        .createUserWithEmailAndPassword(
          email,
          userState.password
        );

      createdFirebaseUser = userCredential.user;

      if (!createdFirebaseUser) {
        throw new Error("Firebase did not return a user account.");
      }

      const uid = createdFirebaseUser.uid;
      const photoURL = `https://gravatar.com/avatar/${uid}?d=identicon`;

      console.log("Authentication user created:", uid);

      // 2. Update Authentication profile.
      await createdFirebaseUser.updateProfile({
        displayName: username,
        photoURL,
      });

      console.log("Authentication profile updated.");

      // 3. Save profile into Realtime Database.
      const userProfile = {
        displayName: username,
        email,
        photoURL,
        createdAt: firebase.database.ServerValue.TIMESTAMP,
      };

      const databaseUserRef = firebase
        .database()
        .ref("users")
        .child(uid);

      console.log("Saving profile to Realtime Database:", {
        uid,
        displayName: username,
        email,
      });

      await databaseUserRef.set(userProfile);

      // 4. Confirm that Firebase actually saved it.
      const savedProfileSnapshot = await databaseUserRef.once(
        "value"
      );

      if (!savedProfileSnapshot.exists()) {
        throw new Error(
          "The account was created, but the database profile was not saved."
        );
      }

      console.log(
        "Realtime Database profile saved successfully:",
        savedProfileSnapshot.val()
      );

      setIsLoading(false);
      setUserState(initialUser);

      // Redirect only after everything succeeds.
      history.replace("/");
    } catch (error) {
      console.error("Registration failed:", error);

      /*
       * Remove the Authentication user when database profile creation
       * fails. This prevents an incomplete account from remaining only
       * in Authentication.
       */
      if (
        createdFirebaseUser &&
        error &&
        !String(error.code || "").startsWith("auth/")
      ) {
        try {
          await createdFirebaseUser.delete();
          console.log("Incomplete Authentication account removed.");
        } catch (deleteError) {
          console.error(
            "Could not remove incomplete account:",
            deleteError
          );
        }
      }

      setIsLoading(false);

      setErrorState([
        {
          message:
            error.message ||
            "Registration failed. Check the browser Console.",
        },
      ]);
    }
  };

  const formatErrors = () =>
    errorState.map((error, index) => (
      <p key={`${error.message}-${index}`}>
        {error.message}
      </p>
    ));

  return (
    <Grid
      verticalAlign="middle"
      textAlign="center"
      className="grid-form"
      id="register"
    >
      <Grid.Column style={{ maxWidth: "500px" }}>
        <Header icon as="h2">
          <div
            style={{
              borderRadius: "55%",
              overflow: "hidden",
              width: "250px",
              height: "230px",
              margin: "0 auto",
            }}
          >
            <img
              src={cloudchat}
              alt="CloudChat"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </div>

          Register
        </Header>

        <Form inverted onSubmit={onSubmit}>
          <Segment inverted stacked>
            <Form.Input
              name="userName"
              value={userState.userName}
              icon="user"
              iconPosition="left"
              onChange={handleInput}
              type="text"
              placeholder="User Name"
              disabled={isLoading}
            />

            <Form.Input
              name="email"
              value={userState.email}
              icon="mail"
              iconPosition="left"
              onChange={handleInput}
              type="email"
              placeholder="User Email"
              disabled={isLoading}
            />

            <Form.Input
              name="password"
              value={userState.password}
              icon="lock"
              iconPosition="left"
              onChange={handleInput}
              type="password"
              placeholder="User Password"
              disabled={isLoading}
            />

            <Form.Input
              name="confirmpassword"
              value={userState.confirmpassword}
              icon="lock"
              iconPosition="left"
              onChange={handleInput}
              type="password"
              placeholder="Confirm Password"
              disabled={isLoading}
            />
          </Segment>

          <Button
            type="submit"
            inverted
            disabled={isLoading}
            loading={isLoading}
          >
            Submit
          </Button>
        </Form>

        {errorState.length > 0 && (
          <Message error>
            <h3>Errors</h3>
            {formatErrors()}
          </Message>
        )}
      </Grid.Column>
    </Grid>
  );
};

export default Register;