import express from 'express';
import { register, login } from '../controllers/authController.js';
import { rateLimit } from 'express-rate-limit';
import { check, validationResult } from 'express-validator';

const router = express.Router();

// Middleware de validation pour l'inscription
const validateRegister = [
  check('username', 'Le nom est requis').not().isEmpty(),
  check('email', 'Veuillez inclure un email valide').isEmail(),
  check('password', 'Le mot de passe doit faire 6 caractères minimum').isLength({ min: 6 })
];

// Le type est vérifié : bcrypt échoue sur autre chose qu'une chaîne.
const validateLogin = [
  check('email', 'E-mail et mot de passe requis').isString().notEmpty(),
  check('password', 'E-mail et mot de passe requis').isString().notEmpty()
];

// Dix échecs par adresse et par quart d'heure ; les connexions réussies ne comptent pas.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { msg: 'Trop de tentatives, réessayez dans 15 minutes.' }
});

// Fonction pour gérer les erreurs de validation
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ msg: errors.array()[0].msg });
  }
  next();
};

// Routes
router.post('/register', validateRegister, handleValidationErrors, register);
router.post('/login', loginLimiter, validateLogin, handleValidationErrors, login);

export default router;